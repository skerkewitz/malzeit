"""Tests for rooms: the room in memory, and the room interface over HTTP (room-server, rooms
and shared-board specs)."""

from __future__ import annotations

import contextlib
import hashlib
import http.client
import json
import queue
import re
import random
import socket
import struct
import sys
import threading
import time
import unittest
from unittest import mock

from malzeit_server.handler import MAX_SKIPPED, AppHandler
from malzeit_server.rooms import (
    COLOURS,
    EXPIRY,
    LARGE_REQUEST,
    MAX_BOARD,
    MAX_DEPTH,
    MAX_OBJECTS,
    MAX_PATCHES,
    MAX_PICTURE,
    MAX_PICTURE_PIXELS,
    MAX_REQUEST,
    MAX_ROOM_PICTURES,
    MAX_ROOMS,
    FRESH,
    MAX_UNJOINED,
    MAX_WAITING,
    RUN,
    Board,
    MessageError,
    Room,
    Rooms,
    Stream,
    apply_patches,
    decode,
    encode,
    version_from_query,
)
from malzeit_server.server import AppServer

from tests.test_server import AppFolder


def note(id, x=0):
    return {"id": id, "type": "note", "x": x, "y": 0, "w": 100, "h": 100, "text": "", "color": "#ffe066"}


HOUR = 3600.0
V = 3
"""The malzeit version the browsers of these tests send."""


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
        if data is None:
            return out
        out.append(as_a_browser(data[len("data: "):]))


class Clock:
    """A clock the test moves, in place of time.monotonic."""

    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now

    def forward(self, seconds):
        self.now += seconds


def wait_until(condition, timeout=5.0):
    """Waits until `condition()` holds, looking every few milliseconds; returns whether it did."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        if condition():
            return True
        time.sleep(0.005)
    return bool(condition())


def leave(room, client):
    room.handle(client, [{"type": "leave"}], V)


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

    def test_a_whole_number_a_browser_cannot_hold_exactly_is_refused(self):
        too_large = "a whole number is too large for a browser to read exactly"
        for number in ["9007199254740992", "-9007199254740992", "1" + "0" * 300]:
            for text in ["%s", "[1, %s]", '{"x": {"y": [%s]}}']:
                self.assertEqual(self.refused((text % number).encode()), too_large)
        self.assertEqual(decode(b"[9007199254740991, -9007199254740991]"), [2**53 - 1, -(2**53 - 1)])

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

    def test_an_event_can_be_sent_whatever_the_strings(self):
        for text in [LONE_SURROGATE, "\udc00", "a\ud800\ud800b", "\\\udfff", "Zo\u00eb \U0001f600", "\x00\u2028"]:
            event = {"type": "change", "patches": [{"add": {"id": "n", "type": "note", "text": text, text: 1}}]}
            # As the stream sends it.
            sent = encode(event).encode("utf-8").decode("utf-8")
            self.assertEqual(as_a_browser(sent[len("data: "):]), event)

    def test_only_half_a_surrogate_pair_is_escaped(self):
        # A character outside ASCII counts once, as the limits on a board and a stream expect.
        self.assertEqual(encode({"text": "Zo\u00eb \U0001f600"}), 'data: {"text":"Zo\u00eb \U0001f600"}\n\n')
        self.assertEqual(encode({"text": "a" + LONE_SURROGATE}), 'data: {"text":"a\\ud83d"}\n\n')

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


def apply_by_search(objects, patches):
    """The rules of applying patches, written as plainly as web/src/engine/patch.ts states them:
    the slow way, searching the board for each patch, to check Board against."""
    for patch in patches:
        if "add" in patch:
            if any(o["id"] == patch["add"]["id"] for o in objects):
                continue
            index = patch.get("index")
            if index is None or index >= len(objects):
                objects.append(patch["add"])
            else:
                objects.insert(index, patch["add"])
        else:
            at = next((i for i, o in enumerate(objects) if o["id"] == patch.get("remove", patch.get("set"))), None)
            if at is None:
                continue
            if "remove" in patch:
                del objects[at]
            else:
                changed = dict(objects[at])
                for key, value in patch["props"].items():
                    if key not in ("id", "type"):
                        if value is None:
                            changed.pop(key, None)
                        else:
                            changed[key] = value
                objects[at] = changed


class BoardTest(unittest.TestCase):
    def test_a_board_applies_patches_as_searching_does(self):
        # Random changes of every kind, one after another to the same Board. In turns they mostly
        # add, many at one place, and mostly remove, so that runs of ids are cut in two and get empty.
        for size, changes, most in ((0, 60, 40), (300, 60, 40), (4 * RUN, 24, 6 * RUN)):
            rng = random.Random(size)
            objects = [note("o%d" % i) for i in range(size)]
            board = Board(objects)
            expected = list(objects)
            ids = 2 * size + 100
            for change in range(changes):
                removes = 0.1 if change % 8 < 4 else 0.8
                place = rng.randrange(ids)
                patches = []
                for _ in range(rng.randrange(1, most)):
                    i = "o%d" % rng.randrange(ids)
                    kind = rng.random()
                    if kind < removes:
                        patches.append({"remove": i})
                        if rng.random() < 0.2:
                            patches.append({"add": note(i, 10), "index": rng.randrange(ids)})
                    elif kind < 0.9:
                        patch = {"add": note(i, rng.randrange(9))}
                        if rng.random() < 0.7:
                            patch["index"] = rng.choice((0, place, place, place, rng.randrange(ids)))
                        patches.append(patch)
                    else:
                        patches.append({"set": i, "props": {"x": rng.randrange(9), "text": None if rng.random() < 0.2 else "t"}})
                board.commit(board.plan(patches))
                apply_by_search(expected, patches)
                self.assertEqual(board.objects(), expected)
                self.assertEqual(len(board), len(expected))

    def test_an_index_counts_from_the_bottom_at_every_edge(self):
        # Every index around the ends of the runs and of the board, and none, on boards of about one
        # and two runs.
        for size in (0, 1, RUN - 1, RUN, RUN + 1, 2 * RUN, 2 * RUN + 1):
            objects = [note("o%d" % i) for i in range(size)]
            for index in (None, 0, 1, RUN - 1, RUN, RUN + 1, size - 1, size, size + 1, size + 1000):
                if index is not None and index < 0:
                    continue  # the server refuses it
                with self.subTest(size=size, index=index):
                    patches = [{"add": note("n%d" % i), "index": index} for i in range(3)]
                    board, expected = Board(objects), list(objects)
                    board.commit(board.plan(patches))
                    apply_by_search(expected, patches)
                    self.assertEqual(board.objects(), expected)

    def test_a_plan_changes_nothing_until_it_is_committed(self):
        board = Board([note("a"), note("b")])
        plan = board.plan([{"remove": "a"}, {"add": note("c"), "index": 0}, {"set": "b", "props": {"x": 5}}])
        self.assertEqual(board.objects(), [note("a"), note("b")])
        self.assertEqual(plan.growth(), 0)
        self.assertEqual(plan.changed, {"a": None, "c": note("c"), "b": note("b", 5)})
        board.commit(plan)
        self.assertEqual(board.objects(), [note("c"), note("b", 5)])

    def test_replacing_a_full_board_takes_as_long_for_each_object_as_a_small_one(self):
        # Issue #571. `commit` is measured against `plan` of the same patches, which never moves an
        # id: how fast the machine is, or how busy, does not matter. The shortest of several runs
        # counts. With one list for the whole order the first three took about 7, 6 and 20 times as
        # long as `plan`, now 0.7, 1.6 and 5. Last to first was never slow and must not become so.
        old = [note("o%d" % i) for i in range(MAX_OBJECTS)]
        rng = random.Random(571)
        removes = [{"remove": o["id"]} for o in old]
        adds = [{"add": note("n%d" % i)} for i in range(MAX_OBJECTS)]
        in_place = [p for i in range(MAX_OBJECTS) for p in (removes[i], dict(adds[i], index=i))]
        at_bottom = [dict(a, index=0) for a in adds]
        at_end = [dict(a, index=i) for i, a in enumerate(adds)]
        out_again = rng.sample([{"remove": a["add"]["id"]} for a in adds], MAX_OBJECTS)
        for order, patches, limit in (
            ("first to last", removes + adds, 3),
            ("random", rng.sample(removes, MAX_OBJECTS) + adds, 3),
            ("each in its place", in_place, 10),
            ("last to first", removes[::-1] + adds, 6),
            ("in at the bottom and out again", at_bottom + out_again, 6),
            # As undo puts back a board cleared from the top down.
            ("last to first, each in at the end", removes[::-1] + at_end, 3),
        ):
            with self.subTest(order=order):
                planned = committed = float("inf")
                for _ in range(5):
                    board = Board(old)
                    started = time.perf_counter()
                    plan = board.plan(patches)
                    between = time.perf_counter()
                    board.commit(plan)
                    committed = min(committed, time.perf_counter() - between)
                    planned = min(planned, between - started)
                self.assertLess(committed / planned, limit)

    def test_removing_8000_objects_takes_little_time(self):
        # Issue #36: searching the board for each patch took seconds for this change, as each
        # object is the last one. Front to back, each search ended at the first object.
        room = Rooms(grace=0.05).create([note("o%d" % i) for i in range(8000)], V)
        stream = room.join("a", "Ann", V)
        started = time.perf_counter()
        room.handle("a", [{"type": "change", "id": "c", "patches": [{"remove": "o%d" % i} for i in reversed(range(8000))]}], V)
        took = time.perf_counter() - started
        self.assertEqual(room.objects, [])
        self.assertLess(took, 0.5)
        stream.end()


class RoomTest(unittest.TestCase):
    def setUp(self):
        self.rooms = Rooms(grace=0.05)
        self.room = self.rooms.create([note("n")], V)

    def test_room_ids_are_random_uuids(self):
        other = self.rooms.create([], V)
        self.assertRegex(self.room.id, r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
        self.assertNotEqual(self.room.id, other.id)
        self.assertIs(self.rooms.get(self.room.id), self.room)

    def test_welcome_has_the_board_and_the_people(self):
        anna = self.room.join("anna", "Anna", V)
        welcome = events_of(anna)[0]
        self.assertEqual(welcome["type"], "welcome")
        self.assertEqual(welcome["objects"], [note("n")])
        self.assertEqual(welcome["you"]["name"], "Anna")
        self.assertEqual(welcome["seq"], 0)
        self.assertEqual(welcome["limits"], {"objects": MAX_OBJECTS, "patches": MAX_PATCHES})

    def test_changes_are_numbered_and_reach_everyone_in_order(self):
        anna, stefan = self.room.join("anna", "Anna", V), self.room.join("stefan", "Stefan", V)
        events_of(anna), events_of(stefan)
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"set": "n", "props": {"x": 10}}]}], V)
        self.room.handle("stefan", [{"type": "change", "id": "s1", "patches": [{"set": "n", "props": {"x": 20}}]}], V)
        for stream in (anna, stefan):
            changes = [e for e in events_of(stream) if e["type"] == "change"]
            self.assertEqual([(c["seq"], c["from"], c["id"]) for c in changes], [(1, "anna", "a1"), (2, "stefan", "s1")])
        # The last change of a property wins (shared-board spec, "Both drag the same note").
        self.assertEqual(self.room.objects[0]["x"], 20)

    def test_a_change_sent_again_is_applied_once(self):
        anna = self.room.join("anna", "Anna", V)
        change = {"type": "change", "id": "a1", "patches": [{"add": note("m")}]}
        self.room.handle("anna", [change], V)
        self.room.handle("anna", [change], V)
        self.assertEqual([o["id"] for o in self.room.objects], ["n", "m"])
        self.assertEqual(len([e for e in events_of(anna) if e["type"] == "change"]), 1)
        # A reconnect is told which changes arrived.
        self.assertEqual(events_of(self.room.join("anna", "Anna", V))[0]["applied"], ["a1"])

    def test_back_after_a_long_drop(self):
        # Room-server spec, "A change is applied once": Anna's move was applied, her answer and
        # stream were lost, and she stayed away past the grace period.
        anna, stefan = self.room.join("anna", "Anna", V), self.room.join("stefan", "Stefan", V)
        move = {"type": "change", "id": "a1", "patches": [{"set": "n", "props": {"x": 50}}]}
        self.room.handle("anna", [move], V)
        self.room.close_stream("anna", anna)
        time.sleep(0.2)
        self.assertNotIn("anna", self.room.people)
        self.room.handle("stefan", [{"type": "change", "id": "s1", "patches": [{"set": "n", "props": {"x": 90}}]}], V)
        welcome = events_of(self.room.join("anna", "Anna", V))[0]
        self.assertEqual(welcome["applied"], ["a1"])
        self.room.handle("anna", [move], V)
        self.assertEqual(self.room.objects[0]["x"], 90)
        self.assertEqual([e["id"] for e in events_of(stefan) if e["type"] == "change"], ["a1", "s1"])

    def test_the_ids_of_those_who_left_have_a_bound(self):
        from malzeit_server import rooms as module

        bound, module.REMEMBERED_DEPARTED = module.REMEMBERED_DEPARTED, 3
        try:
            for client, count in (("anna", 2), ("stefan", 2), ("tom", 1)):
                self.room.join(client, client, V)
                self.room.handle(client, [{"type": "change", "id": "%s%d" % (client, i), "patches": []} for i in range(count)], V)
                self.room.handle(client, [{"type": "leave"}], V)
            # Anna left first and is forgotten; Stefan and Tom hold the three ids.
            self.assertEqual(list(self.room.departed), ["stefan", "tom"])
            self.assertEqual(self.room.departed_ids, 3)
            self.assertEqual(events_of(self.room.join("anna", "Anna", V))[0]["applied"], [])
            self.assertEqual(events_of(self.room.join("stefan", "Stefan", V))[0]["applied"], ["stefan0", "stefan1"])
            self.assertEqual((list(self.room.departed), self.room.departed_ids), (["tom"], 1))
        finally:
            module.REMEMBERED_DEPARTED = bound

    def test_progress_and_pointers_go_to_the_others_only(self):
        anna, stefan = self.room.join("anna", "Anna", V), self.room.join("stefan", "Stefan", V)
        events_of(anna), events_of(stefan)
        self.room.handle("anna", [{"type": "presence", "pointer": {"x": 1, "y": 2}, "view": {"x": 0, "y": 0, "w": 10, "h": 10}}], V)
        self.room.handle("anna", [{"type": "progress", "objects": [note("p")], "hidden": ["n"]}], V)
        self.assertEqual(events_of(anna), [])
        got = events_of(stefan)
        self.assertEqual([e["type"] for e in got], ["presence", "progress"])
        self.assertEqual(got[0]["pointer"], {"x": 1, "y": 2})
        self.assertEqual(self.room.objects, [note("n")])

    def test_a_trail_of_the_laser_pointer_goes_to_the_others_and_is_not_kept(self):
        anna, stefan = self.room.join("anna", "Anna", V), self.room.join("stefan", "Stefan", V)
        events_of(anna), events_of(stefan)
        piece = {"id": 1, "points": [1, 2, 0], "ended": True}
        self.room.handle("anna", [{"type": "presence", "laser": [dict(piece, more="x" * 1000)]}], V)
        self.room.handle("anna", [{"type": "presence"}], V)
        self.assertEqual(events_of(anna), [])
        self.assertEqual([e.get("laser") for e in events_of(stefan)], [[piece], None])
        # Whoever joins, or comes back, gets the board and nothing of the trail.
        for client in ("tom", "stefan"):
            self.assertNotIn("points", encode(events_of(self.room.join(client, client, V))))
        self.assertEqual(self.room.objects, [note("n")])

    def test_nine_people_get_eight_different_colours_first(self):
        for i in range(9):
            self.room.join("p%d" % i, "Tom", V)
        colours = [p.colour for p in self.room.people.values()]
        self.assertEqual(sorted(colours[:8]), sorted(COLOURS))
        self.assertEqual(len(self.room.people), 9)

    def test_names_are_checked(self):
        for bad in ["", "   ", "x" * 41]:
            with self.assertRaises(MessageError):
                self.room.join("anna", bad, V)
        self.room.join("anna", "x" * 40, V)
        with self.assertRaises(MessageError):
            self.room.join("bad id!", "Anna", V)

    def test_a_person_leaves_after_the_grace_period(self):
        anna, stefan = self.room.join("anna", "Anna", V), self.room.join("stefan", "Stefan", V)
        events_of(stefan)
        self.room.close_stream("anna", anna)
        time.sleep(0.2)
        self.assertNotIn("anna", self.room.people)
        self.assertEqual(events_of(stefan), [{"type": "left", "client": "anna"}])

    def test_a_reconnect_within_the_grace_period_keeps_the_colour(self):
        anna, stefan = self.room.join("anna", "Anna", V), self.room.join("stefan", "Stefan", V)
        colour = self.room.people["anna"].colour
        events_of(stefan)
        self.room.close_stream("anna", anna)
        self.room.join("anna", "Anna", V)
        time.sleep(0.2)
        self.assertEqual(self.room.people["anna"].colour, colour)
        self.assertEqual(events_of(stefan), [])

    def test_leave_message_leaves_at_once(self):
        self.room.join("anna", "Anna", V)
        stefan = self.room.join("stefan", "Stefan", V)
        events_of(stefan)
        self.room.handle("anna", [{"type": "leave"}], V)
        self.assertEqual(events_of(stefan), [{"type": "left", "client": "anna"}])

    def test_empty_room_keeps_its_board(self):
        anna = self.room.join("anna", "Anna", V)
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": note("m")}]}], V)
        self.room.close_stream("anna", anna)
        time.sleep(0.2)
        self.assertEqual(self.room.people, {})
        welcome = events_of(self.rooms.get(self.room.id).join("stefan", "Stefan", V))[0]
        self.assertEqual([o["id"] for o in welcome["objects"]], ["n", "m"])

    def test_restart_has_no_rooms(self):
        self.assertIsNone(Rooms().get(self.room.id))

    def test_wrong_messages_are_refused_whole(self):
        self.room.join("anna", "Anna", V)
        for batch in [
            "x",
            [{"type": "shout"}],
            [{"type": "change", "id": "a1", "patches": [{"add": {"type": "note"}}]}],
            [{"type": "change", "id": "a1", "patches": [{"set": "n"}]}],
            [{"type": "change", "id": "ok", "patches": [{"remove": "n"}]}, {"type": "presence", "pointer": {"x": "1"}}],
        ]:
            with self.assertRaises(MessageError):
                self.room.handle("anna", batch, V)
        self.assertEqual(self.room.objects, [note("n")])
        with self.assertRaises(MessageError) as refused:
            self.room.handle("nobody", [], V)
        self.assertEqual(refused.exception.status, 403)

    def test_the_board_has_a_size_limit(self):
        from malzeit_server import rooms as module

        self.room.join("anna", "Anna", V)
        limit, module.MAX_BOARD = module.MAX_BOARD, 2000
        try:
            big = dict(note("big"), text="x" * 3000)
            with self.assertRaises(MessageError) as refused:
                self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": big}]}], V)
            self.assertEqual(refused.exception.status, 413)
            self.assertEqual(self.room.objects, [note("n")])
        finally:
            module.MAX_BOARD = limit

    def test_the_board_limit_counts_bytes(self):
        from malzeit_server import rooms as module

        self.room.join("anna", "Anna", V)
        limit, module.MAX_BOARD = module.MAX_BOARD, 2000
        try:
            # 1,500 characters, but 3,000 bytes in UTF-8, as a request and a file carry them.
            wide = dict(note("wide"), text="\u00e9" * 1500)
            with self.assertRaises(MessageError) as refused:
                self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": wide}]}], V)
            self.assertEqual(refused.exception.status, 413)
            with self.assertRaises(MessageError) as refused:
                Rooms().create([wide], V)
            self.assertEqual(refused.exception.status, 413)
            narrow = dict(note("narrow"), text="e" * 1500)
            self.room.handle("anna", [{"type": "change", "id": "a2", "patches": [{"add": narrow}]}], V)
            self.assertEqual(len(self.room.objects), 2)
        finally:
            module.MAX_BOARD = limit

    def test_a_change_has_a_patch_limit(self):
        self.assertEqual(MAX_PATCHES, 40_000)
        self.room.join("anna", "Anna", V)
        too_many = [{"set": "n", "props": {"x": i}} for i in range(MAX_PATCHES + 1)]
        with self.assertRaises(MessageError) as refused:
            self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"remove": "n"}]}, {"type": "change", "id": "a2", "patches": too_many}], V)
        self.assertEqual(refused.exception.status, 413)
        self.assertEqual(self.room.objects, [note("n")])
        self.room.handle("anna", [{"type": "change", "id": "a3", "patches": too_many[:-1]}], V)
        self.assertEqual(self.room.objects, [note("n", MAX_PATCHES - 1)])

    def test_the_board_has_an_object_limit(self):
        self.assertEqual(MAX_OBJECTS, 20_000)
        room = self.rooms.create([note("o%d" % i) for i in range(MAX_OBJECTS - 1)], V)
        room.join("anna", "Anna", V)
        with self.assertRaises(MessageError) as refused:
            room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": note("x")}, {"add": note("y")}]}], V)
        self.assertEqual(refused.exception.status, 413)
        self.assertEqual(len(room.objects), MAX_OBJECTS - 1)
        # Only the count after the change counts: one out and two in makes the board full.
        room.handle("anna", [{"type": "change", "id": "a2", "patches": [{"remove": "o0"}, {"add": note("x")}, {"add": note("y")}]}], V)
        self.assertEqual(len(room.objects), MAX_OBJECTS)
        with self.assertRaises(MessageError) as refused:
            self.rooms.create([note("o%d" % i) for i in range(MAX_OBJECTS + 1)], V)
        self.assertEqual(refused.exception.status, 413)

    def test_a_server_can_have_other_limits_and_names_them_in_the_welcome(self):
        rooms = Rooms(grace=0.05, max_objects=3, max_patches=2)
        with self.assertRaises(MessageError) as refused:
            rooms.create([note("a"), note("b"), note("c"), note("d")], V)
        self.assertEqual(refused.exception.status, 413)
        room = rooms.create([note("a"), note("b")], V)
        anna = room.join("anna", "Anna", V)
        self.assertEqual(events_of(anna)[0]["limits"], {"objects": 3, "patches": 2})
        for patches in ([{"add": note("x")}, {"add": note("y")}], [{"remove": "zz"}] * 3):
            with self.assertRaises(MessageError) as refused:
                room.handle("anna", [{"type": "change", "id": "a%d" % len(patches), "patches": patches}], V)
            self.assertEqual(refused.exception.status, 413)
        self.assertEqual(room.objects, [note("a"), note("b")])
        room.handle("anna", [{"type": "change", "id": "a3", "patches": [{"add": note("x")}, {"set": "a", "props": {"x": 1}}]}], V)
        self.assertEqual(room.objects, [note("a", 1), note("b"), note("x")])
        # A larger patch limit than the default takes a change the default refuses.
        rooms = Rooms(grace=0.05, max_patches=MAX_PATCHES + 10)
        room = rooms.create([], V)
        room.join("anna", "Anna", V)
        room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"remove": "zz"}] * (MAX_PATCHES + 10)}], V)

    def test_the_points_of_a_stroke_pass_as_the_browser_sent_them(self):
        # Compact text from version 4 (ADR-6HRH9JCS): the server keeps it and reads nothing in it.
        anna = self.room.join("anna", "Anna", V)
        events_of(anna)
        compact = {"id": "s", "type": "stroke", "points": "AAoGoG", "color": "#1e1e1e", "width": 3}
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": compact}, {"set": "s", "props": {"points": "KKoGoG"}}]}], V)
        self.assertEqual(self.room.objects[1], dict(compact, points="KKoGoG"))
        stefan = self.room.join("stefan", "Stefan", V)
        self.assertEqual(events_of(stefan)[0]["objects"][1]["points"], "KKoGoG")

    def test_a_lone_surrogate_stays_in_the_board_and_the_welcome(self):
        anna = self.room.join("anna", "Anna", V)
        events_of(anna)
        half = dict(note("half"), text=LONE_SURROGATE)
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": half}]}], V)
        self.assertEqual(events_of(anna)[0]["patches"], [{"add": half}])
        stefan = self.room.join("stefan", "Stefan", V)
        welcome = stefan.get_nowait()
        welcome.encode("utf-8")
        self.assertEqual(as_a_browser(welcome[len("data: "):])["objects"], [note("n"), half])


class VersionTest(unittest.TestCase):
    """Room-server spec, "A room's malzeit version", "A newer browser raises the room's version"
    and "A page that sends no version"."""

    def setUp(self):
        self.rooms = Rooms(grace=0.05)

    def test_an_older_browser_joins(self):
        room = self.rooms.create([], 4)
        anna = room.join("anna", "Anna", 4)
        events_of(anna)
        with self.assertRaises(MessageError) as refused:
            room.join("stefan", "Stefan", 3)
        self.assertEqual(refused.exception.status, 409)
        self.assertEqual(list(room.people), ["anna"])
        self.assertEqual(events_of(anna), [])

    def test_the_same_version(self):
        room = self.rooms.create([note("n")], 3)
        room.join("anna", "Anna", 3)
        self.assertEqual(events_of(room.join("stefan", "Stefan", 3))[0]["objects"], [note("n")])

    def test_a_newer_browser_joins(self):
        room = self.rooms.create([note("n")], 3)
        anna, tom = room.join("anna", "Anna", 3), room.join("tom", "Tom", 3)
        events_of(anna), events_of(tom)
        stefan = room.join("stefan", "Stefan", 4)
        self.assertEqual(room.version, 4)
        # Each older stream gets `outdated` and then ends; the event names the room's version.
        for stream in (anna, tom):
            self.assertEqual(stream.get(timeout=1), encode({"type": "outdated", "version": 4}))
            self.assertIsNone(stream.get(timeout=1))
        self.assertEqual(list(room.people), ["stefan"])
        self.assertEqual([p["client"] for p in events_of(stefan)[0]["people"]], ["stefan"])

    def test_annas_next_message(self):
        room = self.rooms.create([note("n")], 3)
        room.join("anna", "Anna", 3)
        room.join("stefan", "Stefan", 4)
        with self.assertRaises(MessageError) as refused:
            room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"remove": "n"}]}], 3)
        self.assertEqual(refused.exception.status, 409)
        self.assertEqual(room.objects, [note("n")])
        with self.assertRaises(MessageError) as again:
            room.join("anna", "Anna", 3)
        self.assertEqual(again.exception.status, 409)

    def test_an_outdated_stream_that_is_not_read_ends_after_the_grace_period(self):
        room = self.rooms.create([], 3)
        anna = room.join("anna", "Anna", 3)
        room.join("stefan", "Stefan", 4)
        time.sleep(0.2)
        self.assertTrue(anna.ended)
        self.assertIsNone(anna.get(timeout=0))

    def test_a_tab_of_malzeit_0_2_0(self):
        room = self.rooms.create([], 3)
        room.join("anna", "Anna", 3)
        for request in (lambda: room.handle("anna", [], None), lambda: room.handle("", [], None), lambda: room.join("tom", "Tom", None)):
            with self.assertRaises(MessageError) as refused:
                request()
            self.assertEqual(refused.exception.status, 404)
        self.assertEqual(list(room.people), ["anna"])

    def test_a_new_room_without_a_version(self):
        with self.assertRaises(MessageError) as refused:
            self.rooms.create([note("n")], None)
        self.assertEqual(refused.exception.status, 409)
        self.assertEqual(len(self.rooms), 0)

    def test_a_version_is_a_whole_number_in_range(self):
        room = self.rooms.create([], 3)
        for bad in (0, -1, 2**31, 3.0, "3", True, [3]):
            for request in (lambda v=bad: self.rooms.create([], v), lambda v=bad: room.join("anna", "Anna", v), lambda v=bad: room.handle("anna", [], v)):
                with self.assertRaises(MessageError) as refused:
                    request()
                self.assertEqual(refused.exception.status, 400, bad)
        self.assertEqual(version_from_query("2147483647"), 2**31 - 1)
        self.assertIsNone(version_from_query(""))
        for bad in ("0", "2147483648", "12345678901", "3a", "-3", "\u00b3", " 3"):
            with self.assertRaises(MessageError):
                version_from_query(bad)

    def test_a_higher_version_than_any_is_accepted(self):
        room = self.rooms.create([], 3)
        room.join("anna", "Anna", 2**31 - 1)
        self.assertEqual(room.version, 2**31 - 1)

    def test_a_version_probe_without_a_place_in_the_room(self):
        # What the browser's probe after a refused stream gets: 409 for an older version, 403
        # for its own, which is a drop for now.
        room = self.rooms.create([], 4)
        with self.assertRaises(MessageError) as older:
            room.handle("", [], 3)
        with self.assertRaises(MessageError) as same:
            room.handle("", [], 4)
        self.assertEqual((older.exception.status, same.exception.status), (409, 403))


class ExpiryTest(unittest.TestCase):
    """Room-server spec, "Empty rooms expire" and "Rooms in memory", on a clock the test moves."""

    def setUp(self):
        self.clock = Clock()
        self.rooms = Rooms(grace=0.01, clock=self.clock)
        self.room = self.rooms.create([note("n")], V)

    def test_the_default_is_24_hours(self):
        self.assertEqual(EXPIRY, 24 * HOUR)
        self.assertEqual(Rooms().expiry, 24 * HOUR)

    def test_a_day_after_the_call(self):
        self.room.join("anna", "Anna", V)
        leave(self.room, "anna")
        # Empty room: an hour later it is there with its board.
        self.clock.forward(1 * HOUR)
        self.assertIs(self.rooms.get(self.room.id), self.room)
        self.clock.forward(24 * HOUR)
        self.assertIsNone(self.rooms.get(self.room.id))
        self.assertEqual(len(self.rooms), 0)

    def test_back_in_time(self):
        self.room.join("anna", "Anna", V)
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": note("m")}]}], V)
        leave(self.room, "anna")
        self.clock.forward(23 * HOUR)
        self.rooms.get(self.room.id).join("stefan", "Stefan", V)
        self.clock.forward(1 * HOUR)
        leave(self.room, "stefan")
        # The time counts from when the last person left, not from the first time.
        self.clock.forward(23 * HOUR)
        welcome = events_of(self.rooms.get(self.room.id).join("anna", "Anna", V))[0]
        self.assertEqual([o["id"] for o in welcome["objects"]], ["n", "m"])
        leave(self.room, "anna")
        self.clock.forward(24 * HOUR)
        self.assertIsNone(self.rooms.get(self.room.id))

    def test_a_room_nobody_joined(self):
        self.clock.forward(24 * HOUR - 1)
        self.assertIs(self.rooms.get(self.room.id), self.room)
        self.clock.forward(1)
        self.assertIsNone(self.rooms.get(self.room.id))

    def test_a_long_call(self):
        self.room.join("anna", "Anna", V)
        self.room.join("stefan", "Stefan", V)
        self.clock.forward(30 * HOUR)
        self.assertEqual(self.rooms.sweep(), 0)
        self.assertIs(self.rooms.get(self.room.id), self.room)
        # One of the two leaving does not start the time.
        leave(self.room, "anna")
        self.clock.forward(30 * HOUR)
        self.assertIs(self.rooms.get(self.room.id), self.room)

    def test_another_time(self):
        rooms = Rooms(expiry=2 * HOUR, clock=self.clock)
        room = rooms.create([], V)
        room.join("anna", "Anna", V)
        leave(room, "anna")
        self.clock.forward(1 * HOUR)
        self.assertIs(rooms.get(room.id), room)
        self.clock.forward(1 * HOUR)
        self.assertIsNone(rooms.get(room.id))

    def test_a_closed_tab_counts_from_when_the_person_left(self):
        anna = self.room.join("anna", "Anna", V)
        self.assertIsNone(self.room.empty_since)
        self.clock.forward(5 * HOUR)
        self.room.close_stream("anna", anna)
        self.assertTrue(wait_until(lambda: not self.room.people))
        self.assertEqual(self.room.empty_since, self.clock.now)

    def test_sweep_removes_the_rooms_nobody_asks_for(self):
        busy = self.rooms.create([], V)
        busy.join("anna", "Anna", V)
        self.rooms.create([], V)
        self.clock.forward(24 * HOUR)
        late = self.rooms.create([], V)
        # Making a room removed the two that had expired.
        self.assertEqual(len(self.rooms), 2)
        self.clock.forward(24 * HOUR)
        self.assertEqual(self.rooms.sweep(), 1)
        self.assertIsNone(self.rooms.get(late.id))
        self.assertIs(self.rooms.get(busy.id), busy)

    def test_a_room_removed_between_lookup_and_join(self):
        # A request found the room; before it joins, the room expires and is removed.
        found = self.rooms.get(self.room.id)
        data = png()
        found.put_picture(name_of(data), data)
        self.clock.forward(24 * HOUR)
        self.assertEqual(self.rooms.sweep(), 1)
        for call in (
            lambda: found.join("anna", "Anna", V),
            lambda: found.handle("anna", [], V),
            lambda: found.put_picture(name_of(data), data),
        ):
            with self.assertRaises(MessageError) as refused:
                call()
            self.assertEqual(refused.exception.status, 404)
        self.assertIsNone(found.picture(name_of(data)))
        self.assertEqual(found.people, {})

    def test_a_room_joined_in_time_is_not_removed(self):
        # The other order: the join comes first, so the room that looked expired stays.
        self.clock.forward(24 * HOUR)
        self.room.join("anna", "Anna", V)
        self.assertEqual(self.rooms.sweep(), 0)
        self.assertIs(self.rooms.get(self.room.id), self.room)


class LimitTest(unittest.TestCase):
    """Room-server spec, "A limit on the number of rooms"."""

    def setUp(self):
        self.clock = Clock()
        self.rooms = Rooms(grace=0.01, max_rooms=2, clock=self.clock)

    def room_left(self):
        room = self.rooms.create([], V)
        room.join("anna", "Anna", V)
        leave(room, "anna")
        return room

    def room_in_use(self):
        room = self.rooms.create([], V)
        room.join("anna", "Anna", V)
        return room

    def test_the_default_is_100_rooms(self):
        self.assertEqual(MAX_ROOMS, 100)
        self.assertEqual(Rooms().max_rooms, 100)

    def test_an_empty_room_gives_way(self):
        left, busy = self.room_left(), self.room_in_use()
        third = self.rooms.create([], V)
        self.assertIsNone(self.rooms.get(left.id))
        self.assertIs(self.rooms.get(busy.id), busy)
        self.assertIs(self.rooms.get(third.id), third)
        # Whoever still holds the room that gave way is told it is gone.
        with self.assertRaises(MessageError) as refused:
            left.join("anna", "Anna", V)
        self.assertEqual(refused.exception.status, 404)

    def test_the_longest_empty_room_goes_first(self):
        # Made first, left last: what counts is since when a room is empty.
        recent = self.rooms.create([], V)
        recent.join("anna", "Anna", V)
        hour_ago = self.room_left()
        self.clock.forward(59 * 60)
        leave(recent, "anna")
        self.clock.forward(60)
        self.rooms.create([], V)
        self.assertIsNone(self.rooms.get(hour_ago.id))
        self.assertIs(self.rooms.get(recent.id), recent)

    def test_every_room_in_use(self):
        first, second = self.room_in_use(), self.room_in_use()
        with self.assertRaises(MessageError) as refused:
            self.rooms.create([], V)
        self.assertEqual(refused.exception.status, 503)
        self.assertIn("every room", str(refused.exception))
        self.assertIs(self.rooms.get(first.id), first)
        self.assertIs(self.rooms.get(second.id), second)
        self.assertEqual(len(self.rooms), 2)
        # Once a room is free, the next one is made.
        leave(second, "anna")
        self.assertIsInstance(self.rooms.create([], V), Room)
        self.assertIsNone(self.rooms.get(second.id))

    def test_a_room_just_shared_stays_for_its_maker(self):
        busy = self.room_in_use()
        shared = self.rooms.create([note("n")], V)
        self.clock.forward(10)
        with self.assertRaises(MessageError) as refused:
            self.rooms.create([], V)
        self.assertEqual(refused.exception.status, 503)
        self.assertIs(self.rooms.get(shared.id), shared)
        self.assertIs(self.rooms.get(busy.id), busy)
        welcome = events_of(shared.join("stefan", "Stefan", V))[0]
        self.assertEqual([o["id"] for o in welcome["objects"]], ["n"])

    def test_after_the_minute(self):
        self.assertEqual(FRESH, 60)
        self.room_in_use()
        nobody = self.rooms.create([], V)
        self.clock.forward(61)
        third = self.rooms.create([], V)
        self.assertIsNone(self.rooms.get(nobody.id))
        self.assertIs(self.rooms.get(third.id), third)

    def test_rooms_nobody_joined_go_before_used_rooms(self):
        left = self.room_left()
        self.clock.forward(55 * 60)
        nobody = self.rooms.create([], V)
        self.clock.forward(5 * 60)
        self.rooms.create([], V)
        self.assertIsNone(self.rooms.get(nobody.id))
        self.assertIs(self.rooms.get(left.id), left)

    def test_a_loop_of_new_rooms(self):
        # Room-server spec, "Which room gives way": a server at its limit of 20 rooms, every one
        # used and left; a client makes rooms in a loop and joins none.
        self.assertEqual(MAX_UNJOINED, 10)
        rooms = Rooms(grace=0.01, max_rooms=20, clock=self.clock)
        used = []
        for _ in range(20):
            room = rooms.create([], V)
            room.join("anna", "Anna", V)
            leave(room, "anna")
            used.append(room)
        self.clock.forward(60)
        loop = [rooms.create([], V) for _ in range(10)]
        # Ten used rooms gave way, the ones empty longest; then the loop is refused.
        self.assertEqual(sum(1 for r in used if rooms.get(r.id) is r), 10)
        with self.assertRaises(MessageError) as refused:
            rooms.create([], V)
        self.assertEqual((refused.exception.status, refused.exception.reason), (503, "rooms-waiting"))
        self.assertIn("nobody has joined", str(refused.exception))
        # After the minute it only replaces its own rooms, the oldest first.
        self.clock.forward(61)
        for i in range(10):
            rooms.create([], V)
            self.assertIsNone(rooms.get(loop[i].id))
        with self.assertRaises(MessageError):
            rooms.create([], V)
        self.assertEqual(sum(1 for r in used if rooms.get(r.id) is r), 10)
        self.assertEqual(len(rooms), 20)

    def test_the_cap_holds_below_the_limit(self):
        rooms = Rooms(grace=0.01, max_rooms=100, clock=self.clock)
        first = [rooms.create([], V) for _ in range(10)]
        with self.assertRaises(MessageError):
            rooms.create([], V)
        # A room someone joined no longer counts.
        first[0].join("anna", "Anna", V)
        rooms.create([], V)
        self.clock.forward(60)
        rooms.create([], V)
        self.assertIsNone(rooms.get(first[1].id))
        self.assertIs(rooms.get(first[0].id), first[0])

    def test_a_room_that_was_joined_and_left_counts_as_used(self):
        # Made first, but someone was in it: it waits behind the room nobody joined.
        used = self.room_left()
        self.clock.forward(60)
        nobody = self.rooms.create([], V)
        self.clock.forward(2 * 60)
        self.rooms.create([], V)
        self.assertIs(self.rooms.get(used.id), used)
        self.assertIsNone(self.rooms.get(nobody.id))


def pointer(x):
    return {"type": "presence", "pointer": {"x": x, "y": 0}, "view": None}


class StreamTest(unittest.TestCase):
    def test_events_come_out_in_order(self):
        stream = Stream(100)
        self.assertTrue(stream.put("a" * 40))
        self.assertTrue(stream.put("b" * 60))
        self.assertEqual(stream.waiting, 100)
        self.assertEqual(stream.get_nowait(), "a" * 40)
        self.assertEqual(stream.waiting, 60)
        # Room again for what was taken.
        self.assertTrue(stream.put("c" * 40))
        self.assertEqual([stream.get_nowait(), stream.get_nowait()], ["b" * 60, "c" * 40])
        with self.assertRaises(queue.Empty):
            stream.get(0.01)

    def test_more_than_the_bound_ends_the_stream(self):
        stream = Stream(100)
        ended = []
        stream.on_end(lambda: ended.append(True))
        stream.put("a" * 100)
        stream.put("b" * 100)
        self.assertFalse(stream.put("c"))
        self.assertTrue(stream.ended)
        self.assertEqual(ended, [True])
        # What waited is dropped, nothing more is taken, and the reader is told.
        self.assertEqual(stream.waiting, 0)
        self.assertFalse(stream.put("c"))
        self.assertIsNone(stream.get_nowait())
        stream.end()
        self.assertEqual(ended, [True])

    def test_a_connection_set_after_the_end_is_closed_at_once(self):
        stream = Stream(100)
        stream.end()
        ended = []
        stream.on_end(lambda: ended.append(True))
        self.assertEqual(ended, [True])

    def test_ending_wakes_a_waiting_reader(self):
        stream = Stream(100)
        got = []
        reader = threading.Thread(target=lambda: got.append(stream.get(5)))
        reader.start()
        stream.end()
        reader.join(5)
        self.assertEqual(got, [None])

    def test_a_change_as_large_as_a_board_does_not_end_the_stream(self):
        self.assertEqual(MAX_WAITING, 8 * 1024 * 1024)
        stream = Stream()
        self.assertTrue(stream.put("x" * MAX_REQUEST))
        # 8 MB fit behind it, and no more.
        for _ in range(8):
            self.assertTrue(stream.put("x" * 1024 * 1024))
        self.assertFalse(stream.put("x"))
        # A second one behind it does not fit: at most one is left out of the count.
        stream = Stream()
        self.assertTrue(stream.put("x" * MAX_REQUEST))
        self.assertFalse(stream.put("x" * MAX_REQUEST))

    def test_the_bound_leaves_out_the_largest_event_that_still_waits(self):
        stream = Stream(100)
        for size in (30, 500, 20, 40):
            self.assertTrue(stream.put("x" * size))
        self.assertEqual(stream.waiting, 590)
        stream.get_nowait()
        stream.get_nowait()
        # The 500 are taken: 40 is the largest now, and with 20 besides, 80 more fit.
        self.assertTrue(stream.put("x" * 40))
        self.assertTrue(stream.put("x" * 40))
        self.assertFalse(stream.put("x"))


class SlowStreamTest(unittest.TestCase):
    """Room-server spec, "A stream that does not keep up is closed", with a bound of 1000
    characters for 8 MB. Anna's stream is never read after its welcome."""

    def setUp(self):
        self.rooms = Rooms(grace=0.05, stream_limit=1000)
        self.room = self.rooms.create([note("n")], V)
        self.anna = self.room.join("anna", "Anna", V)
        self.assertEqual(json.loads(self.anna.get_nowait()[len("data: "):])["type"], "welcome")
        self.stefan = self.room.join("stefan", "Stefan", V)
        events_of(self.stefan)
        self.assertTrue(self.anna.get_nowait())

    def fall_behind(self):
        """Stefan moves his pointer until more than the bound waits for Anna."""
        for x in range(30):
            self.room.handle("stefan", [pointer(x)], V)
            if self.anna.ended:
                return
        self.fail("the stream was not closed")

    def test_a_browser_that_stops_reading(self):
        self.room.handle("stefan", [pointer(0)], V)
        self.assertFalse(self.anna.ended)
        self.assertGreater(self.anna.waiting, 0)
        self.fall_behind()
        self.assertEqual(self.anna.waiting, 0)
        self.assertEqual(self.room.people["anna"].streams, [])
        # Stefan's stream goes on, and so does the room.
        self.room.handle("stefan", [{"type": "change", "id": "s1", "patches": [{"add": note("m")}]}], V)
        self.assertEqual([e["type"] for e in events_of(self.stefan)], ["change"])
        self.assertFalse(self.stefan.ended)

    def test_connect_again(self):
        colour = self.room.people["anna"].colour
        self.room.handle("anna", [{"type": "change", "id": "a1", "patches": [{"add": note("a")}]}], V)
        self.fall_behind()
        self.room.handle("stefan", [{"type": "change", "id": "s1", "patches": [{"add": note("m")}]}], V)
        events_of(self.stefan)
        # The browser connects again within the grace period: the board as it is now, and
        # which of Anna's changes arrived, so that her browser sends only the others again.
        welcome = events_of(self.room.join("anna", "Anna", V))[0]
        self.assertEqual(welcome["type"], "welcome")
        self.assertEqual([o["id"] for o in welcome["objects"]], ["n", "a", "m"])
        self.assertEqual(welcome["applied"], ["a1"])
        self.assertEqual(welcome["seq"], 2)
        self.assertEqual(welcome["you"]["colour"], colour)
        time.sleep(0.1)
        # For Stefan she never left.
        self.assertEqual(events_of(self.stefan), [])
        self.assertIn("anna", self.room.people)

    def test_never_back(self):
        self.fall_behind()
        self.assertTrue(wait_until(lambda: "anna" not in self.room.people))
        self.assertIn({"type": "left", "client": "anna"}, events_of(self.stefan))

    def test_a_second_tab_of_the_same_person_goes_on(self):
        tab = self.room.join("anna", "Anna", V)
        events_of(tab)
        for x in range(30):
            self.room.handle("stefan", [pointer(x)], V)
            events_of(tab)
        self.assertTrue(self.anna.ended)
        self.assertFalse(tab.ended)
        time.sleep(0.1)
        self.assertEqual(self.room.people["anna"].streams, [tab])

    def test_a_welcome_larger_than_the_bound(self):
        room = self.rooms.create([note("n%d" % i) for i in range(50)], V)
        stream = room.join("anna", "Anna", V)
        # Not counted: a large board would otherwise end its stream on every try.
        self.assertEqual(stream.waiting, 0)
        room.join("stefan", "Stefan", V)
        room.handle("stefan", [pointer(1)], V)
        self.assertFalse(stream.ended)
        welcome = json.loads(stream.get_nowait()[len("data: "):])
        self.assertEqual(len(welcome["objects"]), 50)
        self.assertGreater(len(json.dumps(welcome)), 1000)
        self.assertEqual([e["type"] for e in events_of(stream)], ["joined", "presence"])

    def large_welcome(self):
        """A room whose welcome is about 3000 characters, three times the bound, and Anna's
        stream in it with the welcome not yet taken."""
        room = self.rooms.create([dict(note("n%d" % i), text="x" * 50) for i in range(20)], V)
        room.join("stefan", "Stefan", V)
        stream = room.join("anna", "Anna", V)
        self.assertGreater(stream.allowance, 2000)
        return room, stream

    def test_a_slow_line_and_a_large_board(self):
        # Room-server spec, "A slow line and a large board": while the welcome is written, events
        # up to its size wait; afterwards she gets them all in order.
        room, stream = self.large_welcome()
        self.assertEqual(json.loads(stream.get_nowait()[len("data: "):])["type"], "welcome")
        for i in range(8):
            room.handle("stefan", [{"type": "change", "id": "s%d" % i, "patches": [{"add": dict(note("m%d" % i), text="y" * 60)}]}], V)
        self.assertGreater(stream.waiting, 1000)
        self.assertFalse(stream.ended)
        changes = [e["id"] for e in events_of(stream) if e["type"] == "change"]
        self.assertEqual(changes, ["s%d" % i for i in range(8)])
        # Caught up: the bound is the limit again.
        self.assertEqual(stream.allowance, 0)
        for x in range(30):
            room.handle("stefan", [pointer(x)], V)
        self.assertTrue(stream.ended)

    def test_behind_after_the_welcome(self):
        room, stream = self.large_welcome()
        allowance = stream.allowance
        stream.get_nowait()
        for i in range(8):
            room.handle("stefan", [{"type": "change", "id": "s%d" % i, "patches": [{"add": dict(note("m%d" % i), text="y" * 60)}]}], V)
        # One event taken after the welcome was written; more than the limit still waits, so
        # the allowance stays.
        stream.get_nowait()
        self.assertGreater(stream.waiting, 1000)
        self.assertEqual(stream.allowance, allowance)
        # Her browser stops reading: once more than the welcome's size waits, it is closed.
        for x in range(200):
            room.handle("stefan", [pointer(x)], V)
            if stream.ended:
                break
        self.assertTrue(stream.ended)

    def test_a_small_welcome_keeps_the_limit(self):
        stream = self.room.join("carl", "Carl", V)
        self.assertLess(stream.allowance, 1000)
        events_of(stream)
        for x in range(30):
            self.room.handle("stefan", [pointer(x)], V)
        self.assertTrue(stream.ended)


def png(size=100, seed=0, width=40, height=30):
    """Bytes that start like a PNG of `width` x `height` pixels, `size` long, different for
    each seed: the signature and the start of an IHDR chunk, then filler."""
    head = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR" + struct.pack(">II", width, height)
    return head + bytes((i * 7 + seed) % 256 for i in range(size - len(head)))


def jpeg(width=40, height=30, filler=0):
    """A JPEG header of `width` x `height` pixels: an APP0 segment, then a start of frame."""
    app0 = b"\xff\xe0\x00\x10JFIF\x00" + bytes(9) + bytes(filler)
    app0 = b"\xff\xe0" + struct.pack(">H", len(app0) - 2) + app0[4:]
    sof = b"\xff\xc0\x00\x11\x08" + struct.pack(">HH", height, width) + b"\x03\x01\x22\x00\x02\x11\x01\x03\x11\x01"
    return b"\xff\xd8" + app0 + sof + b"\xff\xd9"


def name_of(data):
    return hashlib.sha256(data).hexdigest()


class PictureTest(unittest.TestCase):
    def setUp(self):
        self.room = Rooms().create([], V)

    def refused(self, name, data):
        with self.assertRaises(MessageError) as caught:
            self.room.put_picture(name, data)
        return caught.exception

    def test_a_picture_comes_back_as_it_was_put(self):
        data = png()
        self.room.put_picture(name_of(data), data)
        self.assertEqual(self.room.picture(name_of(data)), ("image/png", data))
        photo = jpeg()
        self.room.put_picture(name_of(photo), photo)
        self.assertEqual(self.room.picture(name_of(photo)), ("image/jpeg", photo))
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

    def test_a_picture_with_too_many_pixels_is_refused(self):
        # A few bytes can declare 30,000 x 30,000 pixels; each browser would decode them.
        self.assertEqual(MAX_PICTURE_PIXELS, 16_000_000)
        for data in [png(width=30_000, height=30_000), png(width=4001, height=4000), jpeg(30_000, 30_000), jpeg(8000, 2001, filler=300)]:
            error = self.refused(name_of(data), data)
            self.assertEqual(error.status, 413)
            self.assertIn("pixels", str(error))
        self.assertEqual(self.room.pictures, {})
        for data in [png(width=4000, height=4000), jpeg(8000, 2000)]:
            self.room.put_picture(name_of(data), data)
        self.assertEqual(len(self.room.pictures), 2)

    def test_a_picture_that_declares_no_size_is_refused(self):
        for data in [png(width=0), png()[:20], b"\xff\xd8\xff\xe0" + bytes(50), b"\xff\xd8\xff\xd9"]:
            error = self.refused(name_of(data), data)
            self.assertEqual(error.status, 400)
            self.assertIn("how large", str(error))

    def test_a_full_room_refuses_more_and_keeps_what_it_has(self):
        self.assertEqual(MAX_ROOM_PICTURES, 100 * 1024 * 1024)
        # 99 and 2 of 100 bytes stand for 99 MB and 2 MB of 100 MB.
        room = Rooms(picture_limit=100).create([], V)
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
        room = Rooms(picture_limit=150).create([], V)
        data = png(100)
        room.put_picture(name_of(data), data)
        room.put_picture(name_of(data), data)
        self.assertEqual(room.picture_bytes, 100)

    def test_rooms_keep_their_pictures_apart(self):
        data = png()
        self.room.put_picture(name_of(data), data)
        self.assertIsNone(Rooms().create([], V).picture(name_of(data)))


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
        with contextlib.suppress(OSError):
            self.sock.shutdown(socket.SHUT_RDWR)
        self.sock.close()
        self.conn.close()


class RoomHttpTest(unittest.TestCase):
    def setUp(self):
        self.folder = AppFolder()
        self.clock = Clock()
        self.rooms = Rooms(grace=0.1, keepalive=0.2, clock=self.clock)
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
        status, text = self.request("POST", "/api/rooms", {"objects": objects, "version": V})
        self.assertEqual(status, 201)
        return json.loads(text)["id"]

    def events(self, room, client, name, version=V):
        stream = Events(self.port, "/api/rooms/%s/events?client=%s&name=%s&version=%s" % (room, client, name, version))
        self.streams.append(stream)
        return stream

    def send(self, room, client, messages, version=V):
        return self.request("POST", "/api/rooms/%s/messages" % room, {"client": client, "version": version, "messages": messages})[0]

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
        self.send(room, "stefan", [{"type": "presence", "pointer": {"x": 3, "y": 4}, "view": None, "editing": "n"}])
        presence = anna.next("presence")
        self.assertEqual((presence["pointer"], presence["editing"]), ({"x": 3, "y": 4}, "n"))

    def test_a_closed_stream_leaves_the_room(self):
        room = self.create([])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        anna.close()
        self.assertEqual(stefan.next("left")["client"], "anna")

    def test_an_older_stream_is_closed_when_a_newer_browser_joins(self):
        room = self.create([note("n")])
        anna = self.events(room, "anna", "Anna")
        anna.next("welcome")
        stefan = self.events(room, "stefan", "Stefan", 4)
        self.assertEqual([p["client"] for p in stefan.next("welcome")["people"]], ["stefan"])
        self.assertEqual(anna.next("outdated"), {"type": "outdated", "version": 4})
        # The server ends Anna's stream after the event; her reader sees the connection end.
        deadline = time.time() + 5
        while not anna.response.isclosed() and time.time() < deadline:
            time.sleep(0.05)
        self.assertTrue(anna.response.isclosed())
        self.assertEqual(self.events(room, "anna", "Anna").response.status, 409)
        self.assertEqual(self.send(room, "", [], 3), 409)
        self.assertEqual(self.send(room, "", [], 4), 403)

    def test_a_page_without_a_version(self):
        room = self.create([])
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=a&name=A" % room).response.status, 404)
        # The probe of malzeit 0.2.0 after a refused stream.
        self.assertEqual(self.request("POST", "/api/rooms/%s/messages" % room, {"client": "", "messages": []})[0], 404)
        self.assertEqual(self.request("POST", "/api/rooms", {"objects": []})[0], 409)
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=a&name=A&version=x" % room).response.status, 400)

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
            body = '{"client": "%s", "version": %d, "messages": %s}' % (client, V, messages)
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
            status, _ = self.request("POST", "/api/rooms", raw=('{"version": 3, "objects": [{"id": "n", "type": "note", "x": %s}]}' % number).encode())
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
        status, text = self.request("POST", "/api/rooms", raw=('{"version": 3, "objects": [%s]}' % json.dumps(dict(note("n"), text=LONE_SURROGATE))).encode())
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
            self.assertEqual(self.request("POST", "/api/rooms", raw=('{"version": 3, "objects": [{"id": "n", "type": "note", "x": %s}]}' % deep).encode())[0], 400)
        self.assert_usable(room, [anna], [note("n")])

    def test_requests_are_checked(self):
        room = self.create([])
        missing = "00000000-0000-4000-8000-000000000000"
        self.assertEqual(self.send(missing, "anna", []), 404)
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=a&name=A&version=3" % missing).response.status, 404)
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=a&name=&version=3" % room).response.status, 400)
        self.assertEqual(self.send(room, "stranger", []), 403)
        self.assertEqual(self.request("POST", "/api/rooms", {"objects": [{"type": "note"}], "version": V})[0], 400)
        # A request said to be far too large is refused before its body is read.
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.putrequest("POST", "/api/rooms")
        conn.putheader("Content-Length", str(MAX_SKIPPED + 1))
        conn.endheaders()
        self.assertEqual(conn.getresponse().status, 413)
        conn.close()

    def refusal(self, path, body):
        """The status and the reason for programs with which the server answers a POST."""
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)
        try:
            conn.request("POST", path, body=body if isinstance(body, bytes) else json.dumps(body).encode())
            response = conn.getresponse()
            response.read()
            return response.status, response.getheader("Malzeit-Refusal")
        finally:
            conn.close()

    def test_a_refusal_says_why_for_programs(self):
        self.rooms.max_objects, self.rooms.max_patches = 3, 4
        room = self.create([note("a"), note("b")])
        self.events(room, "anna", "Anna").next("welcome")
        messages = "/api/rooms/%s/messages" % room

        def change(*patches):
            return self.refusal(messages, {"client": "anna", "version": V, "messages": [{"type": "change", "id": "c", "patches": patches}]})

        self.assertEqual(change({"add": note("c")}, {"add": note("d")}), (413, "too-many-objects"))
        self.assertEqual(change(*[{"remove": "z"}] * 5), (413, "too-many-patches"))
        self.assertEqual(change({"add": dict(note("c"), text="x" * MAX_BOARD)}), (413, "board-too-large"))
        # Read to its end and dropped, so that the answer arrives and the page does not send it again.
        self.assertEqual(self.refusal(messages, bytes(MAX_REQUEST + 1)), (413, "request-too-large"))
        self.assertEqual(self.refusal("/api/rooms", bytes(MAX_REQUEST + 1)), (413, "request-too-large"))
        self.assertEqual(self.refusal("/api/rooms", {"objects": [note("n%d" % i) for i in range(4)], "version": V}), (413, "too-many-objects"))
        # What a program can do nothing about by itself has no reason of its own.
        self.assertEqual(self.refusal(messages, b"no JSON"), (400, None))
        self.assertEqual(self.rooms.get(room).objects, [note("a"), note("b")])

    def test_why_there_is_no_room_for_programs(self):
        self.rooms.max_rooms = 2
        new = {"objects": [], "version": V}
        first = self.create([])
        self.events(first, "anna", "Anna").next("welcome")
        second = self.create([])
        # The second room gives way within the minute if nobody joins it.
        self.assertEqual(self.refusal("/api/rooms", new), (503, "rooms-waiting"))
        self.events(second, "stefan", "Stefan").next("welcome")
        self.assertEqual(self.refusal("/api/rooms", new), (503, "rooms-in-use"))

    def test_a_board_close_to_the_limit_replaces_another(self):
        def board(name):
            return [dict(note("%s%d" % (name, i)), text="x" * 190_000) for i in range(100)]

        old, new = board("old"), board("new")
        room = self.create(old)
        people = [self.events(room, name, name) for name in ("anna", "stefan")]
        for person in people:
            person.next("welcome")
        patches = [{"remove": o["id"]} for o in old] + [{"add": o} for o in new]
        self.assertEqual(self.send(room, "anna", [{"type": "change", "id": "a1", "patches": patches}]), 204)
        # Everyone gets it as one change, and nobody's stream ends for it.
        for person in people:
            self.assertEqual(len(person.next("change")["patches"]), 200)
        self.assertEqual(self.send(room, "stefan", [{"type": "change", "id": "s1", "patches": [{"set": "new0", "props": {"x": 5}}]}]), 204)
        for person in people:
            self.assertEqual(person.next("change")["id"], "s1")
        self.assertEqual([o["id"] for o in self.rooms.get(room).objects], [o["id"] for o in new])

    def test_large_requests_are_worked_on_one_at_a_time(self):
        room = self.create([note("n")])
        self.events(room, "anna", "Anna").next("welcome")
        large = [{"type": "change", "id": "a1", "patches": [{"add": dict(note("big"), text="x" * LARGE_REQUEST)}]}]
        answers = []
        sender = threading.Thread(target=lambda: answers.append(self.send(room, "anna", large)), daemon=True)
        with self.server.large_requests:
            sender.start()
            sender.join(0.5)
            self.assertEqual(answers, [])
            # It holds up nobody who sends less.
            self.assertEqual(self.send(room, "anna", [{"type": "change", "id": "a2", "patches": [{"add": note("m")}]}]), 204)
        sender.join(10)
        self.assertEqual(answers, [204])
        self.assertEqual([o["id"] for o in self.rooms.get(room).objects], ["n", "m", "big"])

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
        large = b"\x89PNG" + bytes(MAX_PICTURE)
        self.assertEqual(self.picture_request("PUT", room, name_of(large), large)[0], 413)
        # A picture said to be far too large is refused before its body is read.
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.putrequest("PUT", "/api/rooms/%s/pictures/%s" % (room, name_of(data)))
        conn.putheader("Content-Length", str(MAX_SKIPPED + 1))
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

    def test_an_expired_room_answers_as_no_room(self):
        room = self.create([note("n")])
        self.events(room, "anna", "Anna").next("welcome")
        self.assertEqual(self.send(room, "anna", [{"type": "leave"}]), 204)
        self.clock.forward(25 * HOUR)
        # As after a restart: 404 for the stream and for messages, which the browser takes
        # for a room that is gone, and the page for the link.
        self.assertEqual(Events(self.port, "/api/rooms/%s/events?client=anna&name=Anna&version=3" % room).response.status, 404)
        self.assertEqual(self.send(room, "anna", []), 404)
        self.assertEqual(self.request("GET", "/r/%s" % room)[0], 200)

    def test_every_room_in_use(self):
        self.rooms.max_rooms = 2
        first, second = self.create([]), self.create([note("n")])
        anna = self.events(first, "anna", "Anna")
        anna.next("welcome")
        stefan = self.events(second, "stefan", "Stefan")
        stefan.next("welcome")
        status, text = self.request("POST", "/api/rooms", {"objects": [], "version": V})
        self.assertEqual(status, 503)
        self.assertIn("every room this server can hold is in use or was just made", text)
        # Both rooms go on.
        for room, client, stream in ((first, "anna", anna), (second, "stefan", stefan)):
            self.assertEqual(self.send(room, client, [{"type": "change", "id": "c1", "patches": [{"add": note("m")}]}]), 204)
            self.assertEqual(stream.next("change")["from"], client)
        # A room everyone left gives way to the next one.
        self.assertEqual(self.send(first, "anna", [{"type": "leave"}]), 204)
        third = self.create([])
        self.assertEqual(self.send(first, "anna", []), 404)
        self.assertEqual(self.send(second, "stefan", []), 204)
        self.assertEqual(self.events(third, "anna", "Anna").next("welcome")["objects"], [])

    def test_a_stream_that_is_not_read_is_closed(self):
        # Room for two of the events below, so that a stream ends only when its writer is held.
        self.rooms.stream_limit = 500000
        room = self.create([note("n")])
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        # Anna's browser, as a laptop gone to sleep: it asks for the stream and reads nothing.
        before = set(threading.enumerate())
        anna = socket.socket()
        self.addCleanup(anna.close)
        anna.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4096)
        anna.settimeout(5)
        anna.connect(("127.0.0.1", self.port))
        anna.sendall(("GET /api/rooms/%s/events?client=anna&name=Anna&version=3 HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n" % room).encode())
        stefan.next("joined")
        threads = set(threading.enumerate()) - before
        self.assertEqual(len(threads), 1)
        person = self.rooms.get(room).people["anna"]
        (stream,) = person.streams
        # Stefan drags something large about until the socket's buffers are full, the
        # server's write blocks, and more than the bound waits behind it.
        large = dict(note("p"), text="x" * 200000)
        sent = 0
        while not stream.ended and sent < 500:
            self.assertEqual(self.send(room, "stefan", [{"type": "progress", "objects": [large], "hidden": []}]), 204)
            sent += 1
        self.assertTrue(stream.ended)
        # More than the three events the bound alone would take: the rest went to the socket.
        self.assertGreater(sent, 3)
        self.assertEqual(person.streams, [])
        self.assertEqual(stream.waiting, 0)
        # The request thread was held in its write; closing the stream let it finish.
        for thread in threads:
            thread.join(5)
            self.assertFalse(thread.is_alive())
        # Anna sees the connection end, after what the buffers still held.
        try:
            while anna.recv(1 << 20):
                pass
        except ConnectionError:
            pass
        # Nobody opened a new stream within the grace period, so for Stefan she left.
        self.assertEqual(stefan.next("left")["client"], "anna")
        self.assertEqual(self.send(room, "stefan", [{"type": "change", "id": "s1", "patches": [{"add": note("m")}]}]), 204)
        # Awake again, the browser opens a new stream and gets the board as it is now.
        again = self.events(room, "anna", "Anna")
        self.assertEqual([o["id"] for o in again.next("welcome")["objects"]], ["n", "m"])
        self.assertEqual(stefan.next("joined")["client"], "anna")

    def test_a_held_writer_sees_by_itself_that_its_stream_ended(self):
        # On Windows, shutting the connection down does not end a wait for a full connection.
        self.rooms.stream_limit = 500000
        room = self.create([])
        before = set(threading.enumerate())
        with mock.patch.object(AppHandler, "_hang_up", lambda handler: None):
            anna = socket.socket()
            self.addCleanup(anna.close)
            anna.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4096)
            anna.connect(("127.0.0.1", self.port))
            anna.sendall(("GET /api/rooms/%s/events?client=anna&name=Anna&version=3 HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n" % room).encode())
            self.assertTrue(wait_until(lambda: "anna" in self.rooms.get(room).people))
            (thread,) = set(threading.enumerate()) - before
            (stream,) = self.rooms.get(room).people["anna"].streams
            while stream.put("x" * 200000):
                time.sleep(0.001)
            thread.join(5)
            self.assertFalse(thread.is_alive())

    @unittest.skipIf(sys.platform == "win32", "Windows takes the whole welcome into its loopback buffers at once")
    def test_a_slow_line_takes_a_large_board(self):
        # Room-server spec, "A slow line and a large board", with a bound of 100 KB for 8 MB and a
        # board of 12 MB, more than the socket buffers hold (up to 4 MB on Linux).
        room = self.create([note("n")])
        stefan = self.events(room, "stefan", "Stefan")
        stefan.next("welcome")
        for i in range(4):
            big = {"type": "change", "id": "b%d" % i, "patches": [{"add": dict(note("b%d" % i), text="x" * 3000000)}]}
            self.assertEqual(self.send(room, "stefan", [big]), 204)
            stefan.next("change")
        # Streams opened from now on have the small bound.
        self.rooms.get(room).stream_limit = 100000
        # Anna's line is slow: she asks for the stream and reads nothing for now, so the
        # server's write of the welcome is held.
        anna = socket.socket()
        self.addCleanup(anna.close)
        anna.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4096)
        anna.settimeout(5)
        anna.connect(("127.0.0.1", self.port))
        anna.sendall(("GET /api/rooms/%s/events?client=anna&name=Anna&version=3 HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n" % room).encode())
        stefan.next("joined")
        (stream,) = self.rooms.get(room).people["anna"].streams
        # Meanwhile 400 KB of changes, four times the bound.
        for i in range(8):
            change = {"type": "change", "id": "s%d" % i, "patches": [{"add": dict(note("m%d" % i), text="y" * 50000)}]}
            self.assertEqual(self.send(room, "stefan", [change]), 204)
        self.assertGreater(stream.waiting, 100000)
        self.assertFalse(stream.ended)
        # Her line takes it all: the welcome, then every change in order.
        data = b""
        while data.count(b'"type":"change"') < 8:
            chunk = anna.recv(1 << 16)
            self.assertTrue(chunk, "the stream was closed")
            data += chunk
        ids = re.findall(rb'"type":"change","seq":\d+,"from":"[^"]+","id":"(s\d)"', data)
        self.assertEqual(ids, [b"s%d" % i for i in range(8)])
        self.assertIn(b'"type":"welcome"', data)
        self.assertFalse(stream.ended)

    @unittest.skipIf(sys.platform == "win32", "Windows takes the whole welcome into its loopback buffers at once")
    def test_a_slow_line_may_take_longer_than_the_timeout_for_a_board(self):
        # The timeout is for a line that stands still, not for one that is slow.
        room = self.create([dict(note("n"), text="x" * 12_000_000)])
        with mock.patch.object(AppHandler, "timeout", 0.5):
            anna = socket.socket()
            self.addCleanup(anna.close)
            anna.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 65536)
            anna.settimeout(5)
            anna.connect(("127.0.0.1", self.port))
            anna.sendall(("GET /api/rooms/%s/events?client=anna&name=Anna&version=3 HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n" % room).encode())
            got, start = 0, time.monotonic()
            while got < 12_000_000:
                chunk = anna.recv(1 << 16)
                self.assertTrue(chunk, "the stream was closed after %d bytes" % got)
                got += len(chunk)
                # About 8 MB a second: 1.5 s in all, three times the timeout.
                time.sleep(max(0.0, start + got / 8e6 - time.monotonic()))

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


class SweepTest(unittest.TestCase):
    def test_a_serving_server_removes_the_expired_rooms_nobody_asks_for(self):
        folder = AppFolder()
        clock = Clock()
        rooms = Rooms(clock=clock)
        server = AppServer(("127.0.0.1", 0), folder.app, quiet=True, rooms=rooms, sweep_interval=0.01)
        threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True).start()
        try:
            rooms.create([], V)
            busy = rooms.create([], V)
            busy.join("anna", "Anna", V)
            time.sleep(0.05)
            self.assertEqual(len(rooms), 2)
            clock.forward(25 * HOUR)
            # No request comes; the server looks by itself.
            self.assertTrue(wait_until(lambda: len(rooms) == 1))
            self.assertIs(rooms.get(busy.id), busy)
        finally:
            server.shutdown()
            server.server_close()
            folder.cleanup()

    def test_the_server_looks_once_a_minute(self):
        from malzeit_server.server import SWEEP_INTERVAL

        self.assertEqual(SWEEP_INTERVAL, 60.0)


class RoomTimingTest(unittest.TestCase):
    def test_a_lock_per_room(self):
        # Two rooms do not share a lock, so a busy room does not hold up another.
        rooms = Rooms()
        self.assertIsNot(rooms.create([], V).lock, rooms.create([], V).lock)
        self.assertIsInstance(rooms.create([], V), Room)


if __name__ == "__main__":
    unittest.main()
