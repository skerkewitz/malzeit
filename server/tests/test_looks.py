"""Tests for pictures of the board: the question of a participant, the page that draws, and the limits
(room-server spec, "A picture of the board for a participant" and the two after it)."""

from __future__ import annotations

import base64
import struct
import unittest

from malzeit_server.rooms import GRACE, LOOK_TRY, LOOKS_A_MINUTE, MAX_LOOK_BYTES, MAX_LOOKS, MessageError, Rooms
from tests.test_requests import Serving
from tests.test_rooms import Clock, Events, V, events_of, leave, note, wait_until

AREA = {"x": -24, "y": -24, "w": 148, "h": 148}


def png(width=296, height=296, more=b""):
    data = b"\x89PNG\r\n\x1a\n" + struct.pack(">I4sII", 13, b"IHDR", width, height) + more
    return base64.b64encode(data).decode("ascii")


PICTURE = png()


class LookTest(unittest.TestCase):
    """A room with an agent, and pages that join as a test needs them."""

    def setUp(self):
        self.clock = Clock()
        self.room = Rooms(grace=GRACE, clock=self.clock).create([note("n")], V)
        self.streams = {}
        self.join("agent", draws=False)

    def tearDown(self):
        for stream in self.streams.values():
            stream.end()

    def join(self, client, draws=True):
        self.clock.forward(1)
        self.streams[client] = self.room.join(client, client.title(), V, draws)
        for stream in self.streams.values():
            events_of(stream)

    def look(self, name="l1", client="agent", **what):
        self.room.handle(client, [{"type": "look", "id": name, **what}], V)

    def asked(self, client):
        """The questions `client`'s page got since the last time."""
        return [e for e in events_of(self.streams[client]) if e["type"] == "draw"]

    def drawn(self, client, question, picture=PICTURE, **more):
        self.room.handle(client, [{"type": "drawn", "id": question["id"], "picture": picture, "area": AREA, **more}], V)

    def refused(self, status, *arguments, **what):
        with self.assertRaises(MessageError) as caught:
            self.look(*arguments, **what)
        self.assertEqual(caught.exception.status, status)

    def close(self, client):
        self.room.close_stream(client, self.streams[client])

    def test_asked_and_answered(self):
        self.join("anna")
        self.join("stefan")
        self.look(frame="f1")
        [question] = self.asked("stefan")
        self.assertEqual(question, {"type": "draw", "id": question["id"], "frame": "f1"})
        self.assertNotEqual(question["id"], "l1")
        self.assertEqual(events_of(self.streams["anna"]), [])
        self.drawn("stefan", question, missing=1)
        self.assertEqual(events_of(self.streams["agent"]), [{"type": "picture", "id": "l1", "picture": PICTURE, "area": AREA, "missing": 1}])
        for person in ("anna", "stefan"):
            self.assertEqual(events_of(self.streams[person]), [{"type": "looked", "from": "agent"}])
        self.assertEqual(self.room.looks, {})
        # The same answer again finds nobody waiting.
        self.drawn("stefan", question)
        self.assertEqual(events_of(self.streams["agent"]), [])

    def test_a_page_that_was_not_asked(self):
        self.join("anna")
        self.join("stefan")
        self.look()
        [question] = self.asked("stefan")
        self.drawn("anna", question, png(10, 10))
        self.assertEqual(events_of(self.streams["agent"]), [])
        self.drawn("stefan", question)
        self.assertEqual([e["picture"] for e in events_of(self.streams["agent"])], [PICTURE])

    def test_not_in_the_room(self):
        self.join("anna")
        self.refused(403, client="nobody")
        self.assertEqual(self.asked("anna"), [])

    def test_the_active_page_first(self):
        self.join("anna")
        self.join("stefan")
        self.clock.forward(1)
        self.room.handle("anna", [{"type": "presence", "pointer": {"x": 1, "y": 1}}], V)
        self.look()
        [question] = self.asked("anna")
        self.assertEqual(self.asked("stefan"), [])
        # Drawing is not the user's doing: Stefan, who then moves, comes first the next time.
        self.clock.forward(1)
        self.room.handle("stefan", [{"type": "presence"}], V)
        self.clock.forward(1)
        self.drawn("anna", question)
        self.look("l2")
        self.assertEqual(len(self.asked("stefan")), 1)

    def test_a_page_closes_midway(self):
        self.join("stefan")
        self.join("anna")
        self.look(area=AREA)
        [first] = self.asked("anna")
        self.close("anna")
        [second] = self.asked("stefan")
        self.assertEqual(second, first)
        self.drawn("stefan", second)
        self.assertEqual(events_of(self.streams["agent"])[-1]["picture"], PICTURE)

    def test_a_page_leaves_midway_and_was_the_only_one(self):
        self.join("anna")
        self.look()
        leave(self.room, "anna")
        self.assertIn({"type": "picture", "id": "l1", "why": "no-answer"}, events_of(self.streams["agent"]))

    def test_a_page_that_hangs(self):
        self.assertEqual(LOOK_TRY, 8.0)
        self.room.look_try = 0.05
        for name in ("tom", "eva", "stefan", "anna"):
            self.join(name)
        self.look()
        self.assertTrue(wait_until(lambda: not self.room.looks))
        # Three pages at most, the one active last first.
        self.assertEqual([len(self.asked(name)) for name in ("anna", "stefan", "eva", "tom")], [1, 1, 1, 0])
        self.assertEqual(events_of(self.streams["agent"]), [{"type": "picture", "id": "l1", "why": "no-answer"}])

    def test_a_late_picture_is_still_taken(self):
        self.join("stefan")
        self.join("anna")
        self.room.look_try = 0.05
        self.look()
        self.room.look_try = 60.0
        [question] = self.asked("anna")
        self.assertTrue(wait_until(lambda: self.asked("stefan")))
        # That Anna's page cannot draw it after all changes nothing for Stefan's.
        self.drawn("anna", question, None)
        self.assertEqual(self.asked("stefan"), [])
        self.drawn("anna", question)
        self.assertEqual(events_of(self.streams["agent"])[-1]["picture"], PICTURE)

    def test_a_page_that_cannot(self):
        self.join("stefan")
        self.join("anna")
        self.look()
        self.drawn("anna", self.asked("anna")[0], None)
        self.drawn("stefan", self.asked("stefan")[0], None)
        self.assertEqual(events_of(self.streams["agent"]), [{"type": "picture", "id": "l1", "why": "no-answer"}])

    def test_only_older_pages(self):
        self.join("anna", draws=False)
        self.look()
        self.assertEqual(events_of(self.streams["agent"]), [{"type": "picture", "id": "l1", "why": "nobody"}])
        self.assertEqual(events_of(self.streams["anna"]), [])

    def test_the_agent_goes_before_the_picture_comes(self):
        self.join("anna")
        self.look()
        [question] = self.asked("anna")
        self.close("agent")
        self.assertEqual(self.room.looks, {})
        self.drawn("anna", question)
        self.assertEqual(events_of(self.streams["anna"]), [])
        self.refused(400, "l2")

    def test_asked_in_a_loop(self):
        self.join("anna")
        for n in range(LOOKS_A_MINUTE):
            self.look("l%d" % n)
            self.drawn("anna", self.asked("anna")[0])
        self.refused(429)
        self.clock.forward(60)
        self.look()

    def test_two_at_once(self):
        self.join("anna")
        self.look()
        self.refused(429, "l2")
        self.drawn("anna", self.asked("anna")[0])
        self.assertEqual([e["id"] for e in events_of(self.streams["agent"])], ["l1"])

    def test_a_fifth_open_question(self):
        self.join("anna")
        for n in range(MAX_LOOKS):
            self.join("agent%d" % n, draws=False)
            self.look(client="agent%d" % n)
        self.refused(429)

    def test_a_picture_too_large(self):
        self.join("anna")
        self.look()
        [question] = self.asked("anna")
        for picture in (png(1569, 10), png(more=b"\0" * MAX_LOOK_BYTES)):
            with self.assertRaises(MessageError) as caught:
                self.drawn("anna", question, picture)
            self.assertEqual(caught.exception.status, 413)
        self.assertEqual(events_of(self.streams["agent"]), [])


class JoinTest(Serving):
    def test_a_page_says_in_its_address_that_it_draws(self):
        room = self.server.rooms.create([], V)
        for client, more in (("anna", "&draws=1"), ("tom", "")):
            events = Events(self.port, "/api/rooms/%s/events?client=%s&name=%s&version=%d%s" % (room.id, client, client.title(), V, more))
            self.addCleanup(events.close)
            events.next("welcome")
        self.assertEqual({c: (p.name, p.draws) for c, p in room.people.items()}, {"anna": ("Anna", True), "tom": ("Tom", False)})


if __name__ == "__main__":
    unittest.main()
