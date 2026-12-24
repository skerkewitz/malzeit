"""`look`: the tool in a room of the real server, with a page that draws as the test says (room-agent
spec, "See a picture of the board"). That a real page draws the board is web/e2e/board-picture.spec.ts."""

from __future__ import annotations

import base64
import json
import os
import struct
import threading
import time
import unittest
from pathlib import Path
from typing import Any
from unittest import mock

from tests.test_room import NOTE, RoomCase

from malzeit_server import rooms
from objects import VERSION
from room import NO_PICTURE

AREA = {"x": -24.04, "y": -24, "w": 248, "h": 124}
PNG = b"\x89PNG\r\n\x1a\n" + struct.pack(">I4sII", 13, b"IHDR", 496, 248)


class LookTest(RoomCase):
    def setUp(self):
        super().setUp()
        self.questions: list[dict[str, Any]] = []
        self.hold = threading.Event()
        self.hold.set()

    def page(self, missing: int = 0) -> None:
        """Anna's page, which answers each question once `hold` lets it."""
        stream = self.room.join("anna", "Anna", VERSION, draws=True)
        self.addCleanup(stream.end)

        def draw() -> None:
            while True:
                event = stream.get()
                if event is None:
                    return
                question = json.loads(event[len("data: "):])
                if question["type"] != "draw":
                    continue
                self.questions.append(question)
                self.hold.wait(20)
                answer = {"type": "drawn", "id": question["id"], "picture": base64.b64encode(PNG).decode(), "area": AREA, "missing": missing}
                self.room.handle("anna", [answer], VERSION)

        threading.Thread(target=draw, daemon=True).start()

    def in_background(self, *arguments: str) -> tuple[threading.Thread, list[Any]]:
        ran: list[Any] = []
        thread = threading.Thread(target=lambda: ran.append(self.run_tool(*arguments)), daemon=True)
        thread.start()
        self.until(lambda: self.questions)
        return thread, ran

    def test_the_files_go_with_the_agent(self):
        self.page()
        joined = self.start()
        joined.stdout.readline()
        first, second = self.ok("look"), self.ok("look")
        kept = self.folder / "kept.png"
        self.assertEqual(self.ok("look", str(kept))["file"], str(kept))
        self.assertEqual({**first, "file": ""}, {"file": "", "width": 496, "height": 248, "area": {"x": -24.0, "y": -24, "w": 248, "h": 124}, "pixels_per_unit": 2.0})
        files = [Path(first["file"]), Path(second["file"])]
        self.assertNotEqual(*files)
        for file in [*files, kept]:
            self.assertEqual(file.read_bytes(), PNG)
        if os.name != "nt":
            self.assertEqual(files[0].parent.stat().st_mode & 0o777, 0o700)
        self.ok("leave")
        self.assertEqual(joined.wait(10), 0)
        self.assertFalse(files[0].parent.exists())
        self.assertTrue(kept.exists())

    def test_a_frame_or_an_area(self):
        frame = {"type": "frame", "x": 0, "y": 0, "w": 300, "h": 200}
        self.stefan({"add": {**frame, "id": "f-one", "name": "Checkout"}}, {"add": {**frame, "id": "f-two", "name": "Refund"}})
        self.page()
        self.start().stdout.readline()
        self.ok("look", "--frame", "Checkout")
        self.ok("look", "--frame", "f-tw")
        self.ok("look", "--area", "-50", "-20.5", "300", "200")
        asked = [{k: v for k, v in q.items() if k not in ("type", "id")} for q in self.questions]
        self.assertEqual(asked, [{"frame": "f-one"}, {"frame": "f-two"}, {"area": {"x": -50, "y": -20.5, "w": 300, "h": 200}}])
        self.assertIn("no frame has the name", self.refused("look", "--frame", "Payment"))
        self.assertIn("more than one frame", self.refused("look", "--frame", "f-"))
        self.assertIn("no frame", self.refused("look", "--frame", ""))
        self.assertIn("above 0", self.refused("look", "--area", "0", "0", "0", "5"))
        self.assertIn("above 0", self.refused("look", "--area", "nan", "0", "5", "5"))
        self.assertEqual(len(self.questions), 3)

    def test_a_frame_by_the_name_the_agent_gave_it(self):
        self.page()
        self.start().stdout.readline()
        lane = self.ok("change", "-", stdin=[{"add": {"id": "lane", "type": "frame", "name": "Checkout", "x": 0, "y": 0, "w": 300, "h": 200}}])["added"]["lane"]
        self.ok("look", "--frame", "lane")
        self.assertEqual(self.questions[-1]["frame"], lane)
        self.ok("undo")
        self.assertIn("no longer on the board", self.refused("look", "--frame", "lane"))
        # A title still counts when the agent's own frame of that name is gone.
        self.stefan({"add": {"id": "f-one", "type": "frame", "name": "lane", "x": 0, "y": 0, "w": 300, "h": 200}})
        self.ok("look", "--frame", "lane")
        self.assertEqual(self.questions[-1]["frame"], "f-one")

    def test_an_image_that_is_missing(self):
        self.page(missing=1)
        self.start().stdout.readline()
        self.assertEqual(self.ok("look")["grey_boxes"], 1)

    def test_nobody_has_the_board_open(self):
        # Stefan is there, but his page is an older one that cannot draw.
        self.join()
        self.assertIn("nobody in the room has it open in a browser", self.refused("look"))

    def test_no_page_answers(self):
        self.page()
        self.hold.clear()
        self.addCleanup(self.hold.set)
        self.room.look_try = 0.1
        self.start().stdout.readline()
        self.assertIn(NO_PICTURE["no-answer"], self.refused("look"))

    def test_an_empty_board(self):
        self.page()
        self.stefan({"remove": "note-1"}, {"remove": "ink-1"})
        self.start().stdout.readline()
        self.assertIn("the board is empty", self.refused("look"))

    def test_reading_meanwhile(self):
        self.page()
        self.start().stdout.readline()
        self.hold.clear()
        thread, ran = self.in_background("look")
        self.assertEqual(self.ok("read", "--type", "note")["objects"], [NOTE])
        self.assertIn("on its way already", self.refused("look"))
        self.assertEqual(ran, [])
        self.hold.set()
        thread.join(20)
        self.assertEqual(ran[0].returncode, 0, ran[0].stderr)

    def test_the_connection_drops_meanwhile(self):
        self.page()
        joined = self.start()
        joined.stdout.readline()
        self.hold.clear()
        self.addCleanup(self.hold.set)
        thread, ran = self.in_background("look")
        started = time.monotonic()
        with self.room.lock:
            streams = [s for p in self.room.people.values() if p.name.endswith("(AI)") for s in p.streams]
        for stream in streams:
            stream.end()
        thread.join(20)
        self.assertLess(time.monotonic() - started, 10)
        self.assertIn("connection to the room was lost", ran[0].stderr)
        # The agent is back in the room by itself.
        self.assertIn("connection lost", joined.stdout.readline())
        self.assertIn("in the room", joined.stdout.readline())
        self.ok("read")

    def test_too_many(self):
        self.page()
        self.start().stdout.readline()
        with self.room.lock:
            self.room.look_times.extend([self.room.clock()] * rooms.LOOKS_A_MINUTE)
        self.assertIn("too many pictures", self.refused("look"))

    def test_an_older_server(self):
        self.start().stdout.readline()
        with mock.patch.object(self.room, "handle", side_effect=rooms.MessageError("unknown message type")):
            self.assertIn("too old", self.refused("look"))


if __name__ == "__main__":
    unittest.main()
