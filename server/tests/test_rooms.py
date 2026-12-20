"""Tests for rooms: the room in memory, and the room interface over HTTP (server, rooms and
shared-board specs)."""

from __future__ import annotations

import hashlib
import http.client
import json
import queue
import socket
import threading
import time
import unittest

from malzeit_server.rooms import (
    COLOURS,
    MAX_DEPTH,
    MAX_PICTURE,
    MAX_REQUEST,
    MAX_ROOM_PICTURES,
    MessageError,
    Room,
    Rooms,
    apply_patches,
    decode,
    encode,
)
from malzeit_server.server import AppServer

from tests.test_server import AppFolder


def note(id, x=0):
    return {"id": id, "type": "note", "x": x, "y": 0, "w": 100, "h": 100, "text": "", "color": "#ffe066"}


def _not_json(name):
    raise ValueError("%s is not JSON" % name)


def as_a_browser(text):
    """Reads JSON as a browser does: NaN and the infinities, which Python would take, are
    errors."""
    return json.loads(text, parse_constant=_not_json)


def events_of(stream):
    """The events waiting in a room's stream, decoded."""
    out = []
    while True:
        try:
            data = stream.get_nowait()
        except queue.Empty:
            return out
        if data is not None:
            out.append(as_a_browser(data[len("data: "):]))


NOT_NUMBERS = ["NaN", "Infinity", "-Infinity"]
"""What Python reads as a number and JSON does not have."""
TOO_LARGE = ["1e999", "-1e999"]
"""JSON numbers that Python reads as infinity."""
LONE_SURROGATE = "\ud83d"
"""Half of a surrogate pair: a string a browser can send, and UTF-8 cannot carry."""


class JsonTest(unittest.TestCase):
    def refused(self, body):
        with self.assertRaises(MessageError) as caught:
            decode(body)
        self.assertEqual(caught.exception.status, 400)
        return str(caught.exception)

    def test_each_constant_is_refused_wherever_it_stands(self):
        for constant in NOT_NUMBERS:
            for text in ["%s", "[1, %s]", '{"x": %s}', '{"messages": [{"pointer": {"x": 1, "y": %s}}]}']:
                self.assertIn(constant.lstrip("-"), self.refused((text % constant).encode()), text % constant)

    def test_a_number_too_large_is_refused(self):
        for number in TOO_LARGE:
            for text in ["%s", "[1, %s]", '{"x": {"y": [%s]}}']:
                self.assertEqual(self.refused((text % number).encode()), "a number is too large")
        # The largest and the smallest numbers there are stay.
        self.assertEqual(decode(b"[1.7976931348623157e308, -1.7976931348623157e308, 5e-324, 1e-999]")[3], 0.0)

    def test_what_is_not_json_is_refused(self):
        for body in [b"", b"not json", b'{"a": 1', b"\xff\xfe", b'"\xed\xa0\x80"']:
            self.assertEqual(self.refused(body), "not JSON")

    def test_nesting_has_a_limit(self):
        def nested(depth):
            return b"[" * depth + b"]" * depth

        self.assertEqual(MAX_DEPTH, 32)
        decode(nested(MAX_DEPTH))
        decode(b'{"a":' * (MAX_DEPTH - 1) + b"[1.5]" + b"}" * (MAX_DEPTH - 1))
        # Deeper than Python reads at all, too.
        for depth in (MAX_DEPTH + 1, 1000, 200000):
            self.assertIn("deeper than 32 levels", self.refused(nested(depth)))
        self.assertIn("deeper", self.refused(b'{"a":' * MAX_DEPTH + b"[]" + b"}" * MAX_DEPTH))

    def test_an_event_is_ascii_whatever_the_strings(self):
        for text in [LONE_SURROGATE, "\udc00", "Zo\u00eb \U0001f600", "\x00\u2028"]:
            event = {"type": "change", "patches": [{"add": {"id": "n", "type": "note", "text": text, text: 1}}]}
            data = encode(event)
            self.assertTrue(data.isascii())
            # As the stream sends it.
            sent = data.encode("utf-8").decode("utf-8")
            self.assertEqual(as_a_browser(sent[len("data: "):]), event)

    def test_a_surrogate_pair_comes_back_as_its_character(self):
        self.assertEqual(decode(b'"\\ud83d\\ude00"'), "\U0001f600")
        self.assertEqual(decode(b'"\\ud83d"'), LONE_SURROGATE)

    def test_a_number_that_is_not_finite_never_goes_out(self):
        for number in (float("nan"), float("inf"), float("-inf")):
            with self.assertRaises(ValueError):
                encode({"type": "presence", "pointer": {"x": number, "y": 0}})


class PatchTest(unittest.TestCase):
    def test_patches_apply_in_order_and_skip_what_does_not_apply(self):
        objects = [note("a"), note("b")]
        apply_patches(
            objects,
            [
                {"set": "a", "props": {"x": 5, "id": "z", "type": "rect"}},
                {"set": "gone", "props": {"x": 1}},
                {"remove": "gone"},
                {"add": note("a")},
                {"add": note("c"), "index": 0},
                {"add": note("d")},
                {"remove": "b"},
            ],
        )
        self.assertEqual([o["id"] for o in objects], ["c", "a", "d"])
        self.assertEqual(objects[1]["x"], 5)
        self.assertEqual(objects[1]["type"], "note")

    def test_null_removes_a_property(self):
        objects = [{"id": "l", "type": "arrow", "end": {"id": "n", "fx": 0, "fy": 0}}]
        apply_patches(objects, [{"set": "l", "props": {"end": None}}])
        self.assertNotIn("end", objects[0])


class RoomTest(unittest.TestCase):
    def setUp(self):
        self.rooms = Rooms(grace=0.05)
        self.room = self.rooms.create([note("n")])

    def test_room_ids_are_random_uuids(self):
        other = self.rooms.create([])
        self.assertRegex(self.room.id, r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
        self.assertNotEqual(self.room.id, other.id)
        self.assertIs(self.rooms.get(self.room.id), self.room)

    def test_welcome_has_the_board_and_the_people(self):
        anna = self.room.join("anna", "Anna")
        welcome = events_of(anna)[0]
        self.assertEqual(welcome["type"], "welcome")
        self.assertEqual(welcome["objects"], [note("n")])
        self.assertEqual(welcome["you"]["name"], "Anna")
        self.assertEqual(welcome["seq"], 0)

    def test_changes_are_numbered_and_reach_everyone_in_order(self):
        anna, stefan = self.room.join("anna", "Anna"), self.room.join("stefan", "Stefan")
        events_of(anna), events_of(stefan)
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"set": "n", "props": {"x": 10}}]}])
        self.room.handle("stefan", [{"type": "change", "id": "s1", "patches": [{"set": "n", "props": {"x": 20}}]}])
        for stream in (anna, stefan):
            changes = [e for e in events_of(stream) if e["type"] == "change"]
            self.assertEqual([(c["seq"], c["from"], c["id"]) for c in changes], [(1, "anna", "a1"), (2, "stefan", "s1")])
        # The last change of a property wins (shared-board spec, "Both drag the same note").
        self.assertEqual(self.room.objects[0]["x"], 20)

    def test_a_change_sent_again_is_applied_once(self):
        anna = self.room.join("anna", "Anna")
        change = {"type": "change", "id": "a1", "patches": [{"add": note("m")}]}
        self.room.handle("anna", [change])
        self.room.handle("anna", [change])
        self.assertEqual([o["id"] for o in self.room.objects], ["n", "m"])
        self.assertEqual(len([e for e in events_of(anna) if e["type"] == "change"]), 1)
        # A reconnect is told which changes arrived.
        self.assertEqual(events_of(self.room.join("anna", "Anna"))[0]["applied"], ["a1"])

    def test_progress_and_pointers_go_to_the_others_only(self):
        anna, stefan = self.room.join("anna", "Anna"), self.room.join("stefan", "Stefan")
        events_of(anna), events_of(stefan)
        self.room.handle("anna", [{"type": "presence", "pointer": {"x": 1, "y": 2}, "view": {"x": 0, "y": 0, "w": 10, "h": 10}}])
        self.room.handle("anna", [{"type": "progress", "objects": [note("p")], "hidden": ["n"]}])
        self.assertEqual(events_of(anna), [])
        got = events_of(stefan)
        self.assertEqual([e["type"] for e in got], ["presence", "progress"])
        self.assertEqual(got[0]["pointer"], {"x": 1, "y": 2})
        self.assertEqual(self.room.objects, [note("n")])

    def test_nine_people_get_eight_different_colours_first(self):
        for i in range(9):
            self.room.join("p%d" % i, "Tom")
        colours = [p.colour for p in self.room.people.values()]
        self.assertEqual(sorted(colours[:8]), sorted(COLOURS))
        self.assertEqual(len(self.room.people), 9)

    def test_names_are_checked(self):
        for bad in ["", "   ", "x" * 41]:
            with self.assertRaises(MessageError):
                self.room.join("anna", bad)
        self.room.join("anna", "x" * 40)
        with self.assertRaises(MessageError):
            self.room.join("bad id!", "Anna")

    def test_a_person_leaves_after_the_grace_period(self):
        anna, stefan = self.room.join("anna", "Anna"), self.room.join("stefan", "Stefan")
        events_of(stefan)
        self.room.close_stream("anna", anna)
        time.sleep(0.2)
        self.assertNotIn("anna", self.room.people)
        self.assertEqual(events_of(stefan), [{"type": "left", "client": "anna"}])

    def test_a_reconnect_within_the_grace_period_keeps_the_colour(self):
        anna, stefan = self.room.join("anna", "Anna"), self.room.join("stefan", "Stefan")
        colour = self.room.people["anna"].colour
        events_of(stefan)
        self.room.close_stream("anna", anna)
        self.room.join("anna", "Anna")
        time.sleep(0.2)
        self.assertEqual(self.room.people["anna"].colour, colour)
        self.assertEqual(events_of(stefan), [])

    def test_leave_message_leaves_at_once(self):
        self.room.join("anna", "Anna")
        stefan = self.room.join("stefan", "Stefan")
        events_of(stefan)
        self.room.handle("anna", [{"type": "leave"}])
        self.assertEqual(events_of(stefan), [{"type": "left", "client": "anna"}])

    def test_empty_room_keeps_its_board(self):
        anna = self.room.join("anna", "Anna")
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": note("m")}]}])
        self.room.close_stream("anna", anna)
        time.sleep(0.2)
        self.assertEqual(self.room.people, {})
        welcome = events_of(self.rooms.get(self.room.id).join("stefan", "Stefan"))[0]
        self.assertEqual([o["id"] for o in welcome["objects"]], ["n", "m"])

    def test_restart_has_no_rooms(self):
        self.assertIsNone(Rooms().get(self.room.id))

    def test_wrong_messages_are_refused_whole(self):
        self.room.join("anna", "Anna")
        for batch in [
            "x",
            [{"type": "shout"}],
            [{"type": "change", "id": "a1", "patches": [{"add": {"type": "note"}}]}],
            [{"type": "change", "id": "a1", "patches": [{"set": "n"}]}],
            [{"type": "change", "id": "ok", "patches": [{"remove": "n"}]}, {"type": "presence", "pointer": {"x": "1"}}],
        ]:
            with self.assertRaises(MessageError):
                self.room.handle("anna", batch)
        self.assertEqual(self.room.objects, [note("n")])
        with self.assertRaises(MessageError) as refused:
            self.room.handle("nobody", [])
        self.assertEqual(refused.exception.status, 403)

    def test_the_board_has_a_size_limit(self):
        from malzeit_server import rooms as module

        self.room.join("anna", "Anna")
        limit, module.MAX_BOARD = module.MAX_BOARD, 2000
        try:
            big = dict(note("big"), text="x" * 3000)
            with self.assertRaises(MessageError) as refused:
                self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": big}]}])
            self.assertEqual(refused.exception.status, 413)
            self.assertEqual(self.room.objects, [note("n")])
        finally:
            module.MAX_BOARD = limit

    def test_the_size_limit_counts_the_bytes_sent(self):
        from malzeit_server import rooms as module

        self.room.join("anna", "Anna")
        limit, module.MAX_BOARD = module.MAX_BOARD, 2000
        try:
            # 250 characters, sent as 250 escapes of 6 bytes each.
            wide = dict(note("wide"), text="\u00e4" * 250)
            self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": wide}]}])
            self.assertEqual(self.room.size, sum(len(encode(o)) - len("data: \n\n") for o in self.room.objects))
            self.assertGreater(self.room.size, 250 * 6)
            with self.assertRaises(MessageError) as refused:
                self.room.handle("anna", [{"type": "change", "id": "a2", "patches": [{"set": "wide", "props": {"text": "\u00e4" * 400}}]}])
            self.assertEqual(refused.exception.status, 413)
            self.assertEqual(self.room.objects, [note("n"), wide])
        finally:
            module.MAX_BOARD = limit

    def test_a_lone_surrogate_stays_in_the_board_and_the_welcome(self):
        anna = self.room.join("anna", "Anna")
        events_of(anna)
        half = dict(note("half"), text=LONE_SURROGATE)
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": half}]}])
        self.assertEqual(events_of(anna)[0]["patches"], [{"add": half}])
        stefan = self.room.join("stefan", "Stefan")
        welcome = stefan.get_nowait()
        welcome.encode("utf-8")
        self.assertEqual(as_a_browser(welcome[len("data: "):])["objects"], [note("n"), half])


def png(size=100, seed=0):
    """Bytes that start like a PNG, `size` long, different for each seed."""
    head = b"\x89PNG\r\n\x1a\n"
    return head + bytes((i * 7 + seed) % 256 for i in range(size - len(head)))


def name_of(data):
    return hashlib.sha256(data).hexdigest()


class PictureTest(unittest.TestCase):
    def setUp(self):
        self.room = Rooms().create([])

    def refused(self, name, data):
        with self.assertRaises(MessageError) as caught:
            self.room.put_picture(name, data)
        return caught.exception

    def test_a_picture_comes_back_as_it_was_put(self):
        data = png()
        self.room.put_picture(name_of(data), data)
        self.assertEqual(self.room.picture(name_of(data)), ("image/png", data))
        jpeg = b"\xff\xd8\xff\xe0" + bytes(50)
        self.room.put_picture(name_of(jpeg), jpeg)
        self.assertEqual(self.room.picture(name_of(jpeg)), ("image/jpeg", jpeg))
        self.assertIsNone(self.room.picture(name_of(b"other")))

    def test_bytes_that_do_not_match_their_name_are_refused(self):
        error = self.refused(name_of(png(seed=1)), png(seed=2))
        self.assertEqual(error.status, 400)
        self.assertIn("do not match", str(error))
        self.assertEqual(self.room.pictures, {})

    def test_a_wrong_name_or_type_is_refused(self):
        data = png()
        for name in ["", "abc", name_of(data).upper(), name_of(data) + "0", "sha256-" + name_of(data)]:
            self.assertEqual(self.refused(name, data).status, 400)
        gif = b"GIF89a" + bytes(20)
        error = self.refused(name_of(gif), gif)
        self.assertEqual(error.status, 400)
        self.assertIn("PNG or a JPEG", str(error))

    def test_a_picture_too_large_is_refused(self):
        data = png(5 * 1024 * 1024)
        error = self.refused(name_of(data), data)
        self.assertEqual(error.status, 413)
        self.assertEqual(MAX_PICTURE, 4 * 1024 * 1024)

    def test_a_full_room_refuses_more_and_keeps_what_it_has(self):
        self.assertEqual(MAX_ROOM_PICTURES, 100 * 1024 * 1024)
        # 99 and 2 of 100 bytes stand for 99 MB and 2 MB of 100 MB.
        room = Rooms(picture_limit=100).create([])
        first = png(99)
        room.put_picture(name_of(first), first)
        second = png(10, seed=3)
        with self.assertRaises(MessageError) as caught:
            room.put_picture(name_of(second), second)
        self.assertEqual(caught.exception.status, 413)
        self.assertIn("room's pictures", str(caught.exception))
        self.assertEqual(list(room.pictures), [name_of(first)])
        self.assertEqual(room.picture_bytes, 99)

    def test_a_picture_put_twice_counts_once(self):
        room = Rooms(picture_limit=150).create([])
        data = png(100)
        room.put_picture(name_of(data), data)
        room.put_picture(name_of(data), data)
        self.assertEqual(room.picture_bytes, 100)

    def test_rooms_keep_their_pictures_apart(self):
        data = png()
        self.room.put_picture(name_of(data), data)
        self.assertIsNone(Rooms().create([]).picture(name_of(data)))


class Events:
    """An event stream read in the background."""

    def __init__(self, port, path):
        self.conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
        self.conn.request("GET", path)
        self.sock = self.conn.sock
        self.response = self.conn.getresponse()
        self.events: "queue.Queue[dict]" = queue.Queue()
        self.comments = 0
        if self.response.status == 200:
            threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        try:
            while True:
                line = self.response.readline()
                if not line:
                    return
                text = line.decode("utf-8").rstrip("\n")
                if text.startswith("data: "):
                    self.events.put(as_a_browser(text[6:]))
                elif text.startswith(":"):
                    self.comments += 1
        except (OSError, ValueError):
            return

    def next(self, kind):
        """The next event of type `kind`, skipping others."""
        deadline = time.time() + 5
        while time.time() < deadline:
            event = self.events.get(timeout=max(0.01, deadline - time.time()))
            if event["type"] == kind:
                return event
        raise AssertionError("no %s event" % kind)

    def close(self):
        # The reading thread holds the socket open; shut it down as a closed tab would.
        try:
            self.sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        self.sock.close()
        self.conn.close()


class RoomHttpTest(unittest.TestCase):
    def setUp(self):
        self.folder = AppFolder()
        self.rooms = Rooms(grace=0.1, keepalive=0.2)
        self.server = AppServer(("127.0.0.1", 0), self.folder.app, quiet=True, rooms=self.rooms)
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.streams = []

    def tearDown(self):
        for stream in self.streams:
            stream.close()
        self.server.shutdown()
        self.server.server_close()
        self.folder.cleanup()

    def request(self, method, path, body=None, raw=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
            conn.request(method, path, body=data, headers={"Content-Type": "application/json"})
            response = conn.getresponse()
            text = response.read().decode()
            return response.status, text
        finally:
            conn.close()

    def create(self, objects):
        status, text = self.request("POST", "/api/rooms", {"objects": objects})
        self.assertEqual(status, 201)
        return json.loads(text)["id"]

    def events(self, room, client, name):
        stream = Events(self.port, "/api/rooms/%s/events?client=%s&name=%s" % (room, client, name))
        self.streams.append(stream)
        return stream

    def send(self, room, client, messages):
        return self.request("POST", "/api/rooms/%s/messages" % room, {"client": client, "messages": messages})[0]

    def test_open_a_room_link(self):
        room = self.create([])
        status, text = self.request("GET", "/r/%s" % room)
        self.assertEqual(status, 200)
        self.assertIn("<title>malzeit</title>", text)
        # Also a link to a room that does not exist: the app asks the server itself.
        self.assertEqual(self.request("GET", "/r/00000000-0000-4000-8000-000000000000")[0], 200)

    def test_two_people_receive_each_others_changes(self):
        room = self.create([note("n")])
        anna = self.events(room, "anna", "Anna")
        self.assertEqual(anna.next("welcome")["objects"], [note("n")])
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        self.assertEqual(anna.next("joined")["name"], "Stefan")
        self.assertEqual(self.send(room, "anna", [{"type": "change", "id": "a1", "patches": [{"set": "n", "props": {"x": 9}}]}]), 204)
        for stream in (anna, stefan):
            change = stream.next("change")
            self.assertEqual((change["seq"], change["from"]), (1, "anna"))
        self.send(room, "stefan", [{"type": "presence", "pointer": {"x": 3, "y": 4}, "view": None}])
        self.assertEqual(anna.next("presence")["pointer"], {"x": 3, "y": 4})

    def test_a_closed_stream_leaves_the_room(self):
        room = self.create([])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        anna.close()
        self.assertEqual(stefan.next("left")["client"], "anna")

    def test_a_quiet_stream_gets_comment_lines(self):
        room = self.create([])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        time.sleep(0.5)
        self.assertGreater(anna.comments, 0)

    def test_broken_message(self):
        room = self.create([note("n")])
        self.events(room, "anna", "Anna").next("welcome")
        status, _ = self.request("POST", "/api/rooms/%s/messages" % room, raw=b"not json")
        self.assertEqual(status, 400)
        self.assertEqual(self.send(room, "anna", [{"type": "nonsense"}]), 400)
        self.assertEqual(self.events(room, "check", "Check").next("welcome")["objects"], [note("n")])

    def raw_batch(self, room, client, messages):
        """Posts a batch whose messages are JSON text already, and returns the status and the
        reason the server gave."""
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            body = '{"client": "%s", "messages": %s}' % (client, messages)
            conn.request("POST", "/api/rooms/%s/messages" % room, body=body.encode("ascii"), headers={"Content-Type": "application/json"})
            response = conn.getresponse()
            response.read()
            return response.status, response.reason
        finally:
            conn.close()

    def assert_usable(self, room, people, objects):
        """The room takes a change, everyone in it receives it, and a new person gets the
        board."""
        seq = self.rooms.get(room).seq
        self.assertEqual(self.send(room, "anna", [{"type": "change", "id": "after-%d" % seq, "patches": [{"set": "n", "props": {"x": seq + 1}}]}]), 204)
        for person in people:
            self.assertEqual(person.next("change")["seq"], seq + 1)
        late = self.events(room, "late-%d" % seq, "Late")
        self.assertEqual(late.next("welcome")["objects"], [dict(objects[0], x=seq + 1)] + objects[1:])
        late.close()

    def test_numbers_that_are_not_json_are_refused_and_the_room_goes_on(self):
        room = self.create([note("n")])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        for number in NOT_NUMBERS + TOO_LARGE:
            for messages in [
                '[{"type": "change", "id": "bad", "patches": [{"set": "n", "props": {"x": %s}}]}]',
                '[{"type": "change", "id": "bad", "patches": [{"add": {"id": "m", "type": "stroke", "points": [0, %s]}}]}]',
                '[{"type": "progress", "objects": [{"id": "p", "type": "stroke", "points": [%s]}], "hidden": []}]',
                '[{"type": "presence", "pointer": {"x": %s, "y": 0}, "view": null}]',
            ]:
                status, reason = self.raw_batch(room, "anna", messages % number)
                self.assertEqual(status, 400, messages % number)
                self.assertIn("too large" if number in TOO_LARGE else number.lstrip("-"), reason)
            # A new room with such a number is not made.
            status, _ = self.request("POST", "/api/rooms", raw=('{"objects": [{"id": "n", "type": "note", "x": %s}]}' % number).encode())
            self.assertEqual(status, 400)
        self.assertEqual(self.rooms.get(room).objects, [note("n")])
        self.assert_usable(room, [anna, stefan], [note("n")])

    def test_a_lone_surrogate_is_carried_through_and_the_room_goes_on(self):
        room = self.create([note("n")])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        half = dict(note("half"), text=LONE_SURROGATE)
        escaped = json.dumps(half)
        self.assertIn("\\ud83d", escaped)
        self.assertEqual(self.raw_batch(room, "anna", '[{"type": "change", "id": "a1", "patches": [{"add": %s}]}]' % escaped)[0], 204)
        for person in (anna, stefan):
            self.assertEqual(person.next("change")["patches"], [{"add": half}])
        # Passed on as they are, too: work in progress, and a property named by half a pair.
        self.assertEqual(self.raw_batch(room, "anna", '[{"type": "progress", "objects": [%s], "hidden": ["\\udc00"]}]' % escaped)[0], 204)
        self.assertEqual(stefan.next("progress")["hidden"], ["\udc00"])
        self.assertEqual(self.raw_batch(room, "anna", '[{"type": "change", "id": "a2", "patches": [{"set": "half", "props": {"\\ud800": 1}}]}]')[0], 204)
        half["\ud800"] = 1
        for person in (anna, stefan):
            person.next("change")
        self.assert_usable(room, [anna, stefan], [note("n"), half])
        # A room that starts with such a string gives its board to whoever joins.
        status, text = self.request("POST", "/api/rooms", raw=('{"objects": [%s]}' % json.dumps(dict(note("n"), text=LONE_SURROGATE))).encode())
        self.assertEqual(status, 201)
        started = json.loads(text)["id"]
        first = self.events(started, "anna", "Anna")
        self.assertEqual(first.next("welcome")["objects"], [dict(note("n"), text=LONE_SURROGATE)])
        self.assert_usable(started, [first], [dict(note("n"), text=LONE_SURROGATE)])

    def test_nesting_too_deep_is_refused_and_the_room_goes_on(self):
        room = self.create([note("n")])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        for depth in (MAX_DEPTH, 60000, 200000):
            deep = "[" * depth + "]" * depth
            status, reason = self.raw_batch(room, "anna", '[{"type": "change", "id": "deep", "patches": [{"set": "n", "props": {"x": %s}}]}]' % deep)
            self.assertEqual(status, 400)
            self.assertIn("deeper", reason)
            self.assertEqual(self.request("POST", "/api/rooms", raw=('{"objects": [{"id": "n", "type": "note", "x": %s}]}' % deep).encode())[0], 400)
        self.assert_usable(room, [anna], [note("n")])

    def test_requests_are_checked(self):
        room = self.create([])
        missing = "00000000-0000-4000-8000-000000000000"
        self.assertEqual(self.send(missing, "anna", []), 404)
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=a&name=A" % missing).response.status, 404)
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=a&name=" % room).response.status, 400)
        self.assertEqual(self.send(room, "stranger", []), 403)
        self.assertEqual(self.request("POST", "/api/rooms", {"objects": [{"type": "note"}]})[0], 400)
        # A request said to be too large is refused before its body is read.
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.putrequest("POST", "/api/rooms")
        conn.putheader("Content-Length", str(MAX_REQUEST + 1))
        conn.endheaders()
        self.assertEqual(conn.getresponse().status, 413)
        conn.close()

    def picture_request(self, method, room, name, data=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            headers = {"Content-Type": "image/png"} if data is not None else {}
            conn.request(method, "/api/rooms/%s/pictures/%s" % (room, name), body=data, headers=headers)
            response = conn.getresponse()
            return response.status, dict(response.getheaders()), response.read()
        finally:
            conn.close()

    def test_load_a_colleagues_picture(self):
        room = self.create([])
        data = png(1000)
        self.assertEqual(self.picture_request("PUT", room, name_of(data), data)[0], 204)
        status, headers, body = self.picture_request("GET", room, name_of(data))
        self.assertEqual((status, body), (200, data))
        self.assertEqual(headers["Content-Type"], "image/png")
        self.assertIn("immutable", headers["Cache-Control"])
        self.assertEqual(headers["X-Content-Type-Options"], "nosniff")

    def test_picture_requests_are_checked(self):
        room = self.create([])
        data = png()
        missing = "00000000-0000-4000-8000-000000000000"
        self.assertEqual(self.picture_request("PUT", missing, name_of(data), data)[0], 404)
        self.assertEqual(self.picture_request("GET", missing, name_of(data))[0], 404)
        status, headers, _ = self.picture_request("GET", room, name_of(data))
        # A picture not there yet may come later: its absence is not cached.
        self.assertEqual(status, 404)
        self.assertEqual(headers["Cache-Control"], "no-cache")
        self.assertEqual(self.picture_request("GET", room, "abc")[0], 400)
        self.assertEqual(self.picture_request("PUT", room, name_of(png(seed=1)), data)[0], 400)
        self.assertEqual(self.picture_request("PUT", room, "abc", data)[0], 400)
        text = b"<svg/>"
        self.assertEqual(self.picture_request("PUT", room, name_of(text), text)[0], 400)
        self.assertEqual(self.request("POST", "/api/rooms/%s/pictures/%s" % (room, name_of(data)), {})[0], 404)
        # A picture said to be too large is refused before its body is read.
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.putrequest("PUT", "/api/rooms/%s/pictures/%s" % (room, name_of(data)))
        conn.putheader("Content-Length", str(MAX_REQUEST + 1))
        conn.endheaders()
        self.assertEqual(conn.getresponse().status, 413)
        conn.close()
        self.assertEqual(self.rooms.get(room).pictures, {})

    def test_the_room_is_full(self):
        self.rooms.picture_limit = 150
        room = self.create([])
        first, second = png(100), png(100, seed=1)
        self.assertEqual(self.picture_request("PUT", room, name_of(first), first)[0], 204)
        self.assertEqual(self.picture_request("PUT", room, name_of(second), second)[0], 413)
        self.assertEqual(self.picture_request("GET", room, name_of(first))[2], first)
        # Other rooms go on as before.
        other = self.create([])
        self.assertEqual(self.picture_request("PUT", other, name_of(second), second)[0], 204)

    def test_addresses_for_colleagues(self):
        status, text = self.request("GET", "/api/addresses")
        self.assertEqual(status, 200)
        # Bound to 127.0.0.1, the server has nothing to share.
        self.assertEqual(json.loads(text), {"links": []})

    def test_only_the_apps_files_and_the_room_interface_answer(self):
        self.assertEqual(self.request("GET", "/api/other")[0], 404)
        self.assertEqual(self.request("GET", "/r/not-a-room")[0], 404)
        self.assertEqual(self.request("GET", "/assets")[0], 404)
        self.assertEqual(self.request("POST", "/index.html", {})[0], 404)
        self.assertEqual(self.request("GET", "/api/rooms")[0], 404)


class RoomTimingTest(unittest.TestCase):
    def test_a_lock_per_room(self):
        # Two rooms do not share a lock, so a busy room does not hold up another.
        rooms = Rooms()
        self.assertIsNot(rooms.create([]).lock, rooms.create([]).lock)
        self.assertIsInstance(rooms.create([]), Room)


if __name__ == "__main__":
    unittest.main()
