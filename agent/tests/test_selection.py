"""`selection`: the tool in a room of the real server, with pages that answer as the test says (room-agent spec, "Know
what a person has selected"). That a real page tells it is web/e2e/agent-selection.spec.ts."""

from __future__ import annotations

import json
import threading
import time
import unittest
from typing import Any
from unittest import mock

from tests.test_room import NOTE, RoomCase

from malzeit_server import rooms
from objects import VERSION


class SelectionTest(RoomCase):
    def setUp(self):
        super().setUp()
        self.questions: list[str] = []
        self.hold = threading.Event()
        self.hold.set()
        self.addCleanup(self.hold.set)

    def page(self, client: str, name: str, *selected: str) -> None:
        """A person's page with `selected`, which answers each question once `hold` lets it."""
        stream = self.room.join(client, name, VERSION, selects=True)
        self.addCleanup(stream.end)

        def tell() -> None:
            while True:
                event = stream.get()
                if event is None:
                    return
                question = json.loads(event[len("data: "):])
                if question["type"] != "tell":
                    continue
                self.questions.append(client)
                self.hold.wait(20)
                self.room.handle(client, [{"type": "told", "id": question["id"], "selected": list(selected)}], VERSION)

        threading.Thread(target=tell, daemon=True).start()

    def in_background(self, *arguments: str) -> tuple[threading.Thread, list[Any]]:
        ran: list[Any] = []
        thread = threading.Thread(target=lambda: ran.append(self.run_tool(*arguments)), daemon=True)
        thread.start()
        self.until(lambda: self.questions)
        return thread, ran

    def enter(self) -> None:
        self.start().stdout.readline()

    def test_this_note(self):
        self.stefan({"add": {**NOTE, "id": "note-2", "text": "Dinner"}})
        self.page("anna", "Anna", "note-2")
        self.enter()
        self.assertEqual(self.ok("selection", "Anna"), {"person": "Anna", "objects": [{**NOTE, "id": "note-2", "text": "Dinner"}]})

    def test_as_read_prints_it(self):
        frame = {"id": "f", "type": "frame", "name": "Lane", "x": 100, "y": 100, "w": 400, "h": 400}
        self.stefan({"add": frame}, {"add": {**NOTE, "id": "in", "x": 150, "y": 160, "frame": "f"}})
        # The order in which they were picked does not count.
        self.page("anna", "Anna", "ink-1", "in", "f")
        self.enter()
        self.ok("change", "-", stdin=[{"add": {"id": "mine", "type": "text", "x": 0, "y": 900, "text": "Quarterly plan"}}])
        mine = next(o["id"] for o in self.ok("read")["objects"] if o.get("goes_by") == "mine")
        self.page("tom", "Tom", mine)
        for flags in ([], ["--full"], ["--relative"]):
            read = self.ok("read", *flags)["objects"]
            self.assertEqual(self.ok("selection", "Anna", *flags)["objects"], [o for o in read if o["id"] in ("ink-1", "in", "f")])
            self.assertEqual(self.ok("selection", "Tom", *flags)["objects"], [o for o in read if o["id"] == mine])

    def test_nothing_selected(self):
        self.page("anna", "Anna")
        self.enter()
        self.assertEqual(self.ok("selection", "Anna"), {"person": "Anna", "objects": [], "nothing_selected": True})

    def test_deleted_a_moment_ago(self):
        self.page("anna", "Anna", "gone", "note-1")
        self.enter()
        self.assertEqual(self.ok("selection", "Anna"), {"person": "Anna", "objects": [NOTE], "not_on_the_board": ["gone"]})

    def test_two_people_of_one_name(self):
        self.page("anna", "Anna", "note-1")
        self.page("anna-2", "Anna", "ink-1")
        self.enter()
        self.assertIn("2 people in the room are called 'Anna'", self.refused("selection", "Anna"))
        self.assertEqual(self.questions, [])

    def test_the_exact_name_first(self):
        self.page("anna", "Anna", "note-1")
        self.enter()
        self.assertEqual(self.ok("selection", " anna")["person"], "Anna")
        self.page("small", "anna", "ink-1")
        self.assertEqual(self.ok("selection", "anna")["objects"][0]["id"], "ink-1")
        self.assertIn("2 people", self.refused("selection", "ANNA"))
        self.assertEqual(self.questions, ["anna", "small"])

    def test_nobody_of_that_name(self):
        self.page("anna", "Anna", "note-1")
        self.enter()
        self.assertIn("nobody in the room is called 'Tom'; there are: Stefan, Anna", self.refused("selection", "Tom"))
        # The agent is no one to ask either.
        self.assertIn("nobody", self.refused("selection", "Claude (AI)"))
        self.assertEqual(self.questions, [])

    def test_the_page_does_not_answer(self):
        self.page("anna", "Anna", "note-1")
        self.hold.clear()
        self.room.look_try = 0.1
        self.enter()
        self.assertIn("Anna's malzeit did not answer in time", self.refused("selection", "Anna"))

    def test_an_older_page(self):
        # Stefan's page did not say that it can tell its selection.
        self.join()
        self.assertIn("Stefan's malzeit cannot tell what is selected", self.refused("selection", "Stefan"))

    def test_reading_meanwhile(self):
        self.page("anna", "Anna", "note-1")
        self.enter()
        self.hold.clear()
        thread, ran = self.in_background("selection", "Anna")
        self.assertEqual(self.ok("read", "--type", "note")["objects"], [NOTE])
        self.assertIn("is on its way", self.refused("selection", "Anna"))
        self.assertEqual(ran, [])
        self.hold.set()
        thread.join(20)
        self.assertEqual(ran[0].returncode, 0, ran[0].stderr)

    def test_the_connection_drops_meanwhile(self):
        self.page("anna", "Anna", "note-1")
        self.enter()
        self.hold.clear()
        thread, ran = self.in_background("selection", "Anna")
        started = time.monotonic()
        with self.room.lock:
            streams = [s for p in self.room.people.values() if p.name.endswith("(AI)") for s in p.streams]
        for stream in streams:
            stream.end()
        thread.join(20)
        self.assertLess(time.monotonic() - started, 10)
        self.assertIn("connection to the room was lost", ran[0].stderr)

    def test_too_many(self):
        self.page("anna", "Anna", "note-1")
        self.enter()
        with self.room.lock:
            self.room.look_times.extend([self.room.clock()] * rooms.LOOKS_A_MINUTE)
        self.assertIn("too many pictures and selections", self.refused("selection", "Anna"))

    def test_an_older_server(self):
        self.page("anna", "Anna", "note-1")
        self.enter()
        with mock.patch.object(self.room, "handle", side_effect=rooms.MessageError("unknown message type")):
            self.assertIn("too old to give what somebody has selected", self.refused("selection", "Anna"))


if __name__ == "__main__":
    unittest.main()
