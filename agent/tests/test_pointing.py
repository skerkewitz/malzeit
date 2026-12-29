"""`point`: how the pointer and its trail move, and the tool in a room of the real server (room-agent spec, "Point at
something" and what follows it). What a real page shows of it is web/e2e/agent-pointing.spec.ts."""

from __future__ import annotations

import json
import math
import signal
import subprocess
import sys
import threading
import time
import unittest
from typing import Any

from tests.test_room import NOTE, RoomCase

from malzeit_server.rooms import MAX_TRAIL_POINTS

from objects import VERSION
from pointing import KEPT, SEND_EVERY, Leg, target_at, target_of

VIEW = {"x": -100, "y": -100, "w": 1400, "h": 800}
BOX = {"id": "b", "type": "shape", "shape": "rect", "x": 100, "y": 50, "w": 200, "h": 80, "color": "#1e1e1e", "width": 3}


def box_of_way(way: list[Any]) -> list[int]:
    xs, ys = zip(*way)
    return [round(v) for v in (min(xs), min(ys), max(xs), max(ys))]


class LegTest(unittest.TestCase):
    def leg(self, seconds: float = 5) -> Leg:
        target = target_of(BOX, {"b": BOX}, [VIEW])
        assert target is not None
        return Leg(target, seconds)

    def test_round_the_object_and_to_rest(self):
        leg = self.leg()
        self.assertEqual(box_of_way(leg.target.way), [88, 38, 312, 142])
        points = leg.trail(0, 2)
        self.assertEqual([round(v) for v in box_of_way(list(zip(points[::3], points[1::3])))], [88, 38, 312, 142])
        rests = [leg.pointer(t) for t in (2, 3.5, 5.5)]
        self.assertEqual(rests, [leg.target.way[-1]] * 3)

    def test_it_moves_smoothly(self):
        leg = self.leg()
        places = [leg.pointer(i * SEND_EVERY) for i in range(int(leg.length / SEND_EVERY))]
        self.assertLess(max(math.dist(a, b) for a, b in zip(places, places[1:])), 30)

    def test_the_trail_stays_whole_while_the_pointer_rests(self):
        # At each moment every part of the way has a point that has not begun to fade, which it does after 3 seconds.
        for seconds in (5, 12, 30):
            leg = self.leg(seconds)
            drawn = [
                (i * SEND_EVERY - age / 1000, (x, y))
                for i in range(1, int(leg.length / SEND_EVERY) + 1)
                for x, y, age in zip(*[iter(leg.trail((i - 1) * SEND_EVERY, i * SEND_EVERY))] * 3)
            ]
            corners = [(88, 90), (200, 38), (312, 90), (200, 142)]
            # The last round is left out when it would be cut off, so the trail may begin to fade at the very end.
            for t in range(2, int(seconds)):
                fresh = [p for at, p in drawn if t - 3 <= at <= t]
                for corner in corners:
                    self.assertLess(min(math.dist(corner, p) for p in fresh), 5, (seconds, t, corner))

    def test_a_stall_sends_no_more_than_the_server_takes(self):
        points = self.leg(30).trail(0, 20)
        self.assertLessEqual(len(points) / 3, MAX_TRAIL_POINTS)
        self.assertLessEqual(max(points[2::3]), KEPT * 1000)
        self.assertGreaterEqual(min(points[2::3]), 0)

    def test_an_arrow_that_bends(self):
        held = {o["id"]: o for o in (BOX, {**BOX, "id": "c", "x": 600, "y": 400})}
        line = {"id": "l", "type": "connector", "route": "elbow", "start": {"id": "b", "fx": 1, "fy": 0.5}, "end": {"id": "c", "fx": 0.5, "fy": 0},
                "x1": 300, "y1": 90, "x2": 700, "y2": 400, "color": "#1e1e1e", "width": 3}
        target = target_of(line, held, [VIEW])
        assert target is not None
        self.assertEqual([tuple(map(round, p)) for p in (target.way[0], target.way[-1])], [(300, 90), (700, 400)])
        self.assertIn((700, 90), [tuple(map(round, p)) for p in target.way])
        leg = Leg(target, 5)
        self.assertEqual(leg.pointer(4), target.way[-1])
        # The next round runs back, or a line would go across the board.
        points = leg.trail(0, leg.length)
        places = list(zip(points[::3], points[1::3]))
        self.assertLess(max(math.dist(a, b) for a, b in zip(places, places[1:])), 30)

    def test_a_frame_larger_than_the_window(self):
        frame = {"id": "f", "type": "frame", "name": "All", "x": -5000, "y": -5000, "w": 10000, "h": 10000}
        elsewhere = {**VIEW, "x": 90000}
        for views in ([VIEW], [elsewhere, VIEW], [VIEW, elsewhere]):
            target = target_of(frame, {"f": frame}, views)
            assert target is not None
            x1, y1, x2, y2 = box_of_way(target.way)
            self.assertTrue(-100 < x1 < x2 < 1300 and -100 < y1 < y2 < 700, (x1, y1, x2, y2))
        # Nobody sees any of it: then round all of it.
        target = target_of(frame, {"f": frame}, [elsewhere])
        assert target is not None
        self.assertLess(box_of_way(target.way)[0], -5000)

    def test_a_line_longer_than_the_window(self):
        line = {"id": "l", "type": "connector", "x1": -5000, "y1": 300, "x2": 5000, "y2": 300, "color": "#1e1e1e", "width": 3}
        target = target_of(line, {"l": line}, [VIEW])
        assert target is not None
        x1, _, x2, _ = box_of_way(target.way)
        self.assertTrue(-100 < x1 < 300 < 900 < x2 < 1300, (x1, x2))

    def test_as_far_away_on_the_screen_at_every_zoom(self):
        far = target_at(0, 0, [{"x": -7000, "y": -4000, "w": 14000, "h": 8000}])
        near = target_at(0, 0, [{"x": -70, "y": -40, "w": 140, "h": 80}])
        self.assertAlmostEqual(far.way[0][0] / near.way[0][0], 100)

    def test_what_has_no_place(self):
        self.assertIsNone(target_of({"id": "x", "type": "note"}, {}, []))
        self.assertIsNone(target_of({"id": "x", "type": "connector"}, {}, []))


class PointTest(RoomCase):
    """Anna's page hears what the room passes on."""

    def setUp(self):
        super().setUp()
        self.heard: list[tuple[float, dict[str, Any]]] = []
        stream = self.room.join("anna", "Anna", VERSION)
        self.addCleanup(stream.end)

        def hear() -> None:
            while True:
                event = stream.get()
                if event is None:
                    return
                if event.startswith("data: "):
                    self.heard.append((time.monotonic(), json.loads(event[len("data: "):])))

        threading.Thread(target=hear, daemon=True).start()

    def enter(self) -> subprocess.Popen[str]:
        joined = self.start()
        joined.stdout.readline()
        return joined

    def looks(self, client: str, **view: float) -> None:
        self.room.handle(client, [{"type": "presence", "pointer": None, "view": {**VIEW, **view}, "editing": None}], VERSION)

    def pointers(self) -> list[dict[str, Any]]:
        return [e for _, e in list(self.heard) if e["type"] == "presence" and e["from"] not in ("anna", "stefan")]

    def pointing(self, *arguments: str) -> subprocess.Popen[str]:
        """Starts `point` and waits until its trail is drawn."""
        # A shell that starts the tests in the background makes them deaf to Ctrl+C, and the command with them.
        started = subprocess.Popen(
            [sys.executable, str(self.tool), "point", *arguments], env=self.env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8",
        )
        self.addCleanup(started.communicate)
        self.addCleanup(started.kill)
        self.until(lambda: any(e.get("laser") for e in self.pointers()))
        return started

    def ends(self) -> dict[str, Any]:
        self.until(lambda: self.pointers()[-1]["pointer"] is None)
        return self.pointers()[-1]

    def test_point_at_a_box(self):
        self.enter()
        self.ok("change", "-", stdin=[{"add": {"id": "mine", "type": "shape", "shape": "rect", "x": 400, "y": 0, "w": 200, "h": 80}}])
        self.looks("stefan")
        self.looks("anna")
        before, seq = self.room.objects, self.room.seq
        self.assertEqual(self.ok("point", "mine", "--seconds", "1"), {"pointed_at": [{"object": "mine", "outside_the_view_of": []}], "view_not_known_of": []})
        self.assertEqual((self.room.objects, self.room.seq), (before, seq))
        self.ends()
        sent = self.pointers()
        self.assertTrue(all(e["view"] is None for e in sent))
        self.assertEqual([e["pointer"] is None for e in sent], [False] * (len(sent) - 1) + [True])
        ids = {piece["id"] for e in sent for piece in e.get("laser", [])}
        self.assertEqual(sent[-1]["laser"], [{"id": ids.pop(), "points": [], "ended": True}])
        self.assertFalse(ids)
        points = [v for e in sent for piece in e.get("laser", []) for v in piece["points"]]
        self.assertEqual(box_of_way(list(zip(points[::3], points[1::3]))), [388, -12, 612, 92])

    def test_no_more_messages_than_a_browser_sends(self):
        self.enter()
        started = time.monotonic()
        self.ok("point", "note-1", "--seconds", "1")
        self.assertLessEqual(len(self.pointers()), (time.monotonic() - started) / SEND_EVERY + 2)

    def test_one_after_the_other(self):
        self.enter()
        self.stefan({"add": {**NOTE, "id": "far", "x": 3000}}, {"add": {"id": "line", "type": "connector", "x1": 1000, "y1": 0, "x2": 1400, "y2": 0, "color": "#1e1e1e", "width": 3}})
        answer = self.ok("point", "far", "line", "note-1", "--seconds", "1")
        self.assertEqual([shown["object"] for shown in answer["pointed_at"]], ["far", "line", "note-1"])
        starts: dict[int, float] = {}
        ended = []
        for event in self.pointers():
            for piece in event.get("laser", []):
                if piece["points"]:
                    starts.setdefault(piece["id"], piece["points"][0])
                if piece.get("ended"):
                    ended.append(piece["id"])
        self.assertEqual([round(x, -3) for x in starts.values()], [3000, 1000, 0])
        self.assertEqual(ended, list(starts))
        # A trail of the next command goes on with none of these, which may still fade.
        self.ok("point", "--at", "300", "180", "--seconds", "1")
        self.assertGreater(self.ends()["laser"][0]["id"], max(starts))

    def test_a_place(self):
        self.enter()
        self.looks("anna")
        self.assertEqual(self.ok("point", "--at", "300", "180", "--seconds", "1")["pointed_at"], [{"at": [300, 180], "outside_the_view_of": []}])
        x1, y1, x2, y2 = box_of_way([(x, y) for e in self.pointers() for p in e.get("laser", []) for x, y in zip(p["points"][::3], p["points"][1::3])])
        self.assertEqual((x1 + x2, y1 + y2), (600, 360))

    def test_what_is_refused_shows_nothing(self):
        self.enter()
        self.stefan({"add": {**NOTE, "id": "note-2"}}, {"add": {"id": "odd", "type": "note"}})
        self.assertIn("no object has the name 'gone'", self.refused("point", "note-1", "gone"))
        self.assertIn("more than one object has the name 'note'", self.refused("point", "note"))
        self.assertIn("where 'odd' is on the board cannot be told", self.refused("point", "note-1", "odd"))
        self.assertIn("name one or more objects, or a place", self.refused("point"))
        self.assertIn("name one or more objects, or a place", self.refused("point", "note-1", "--at", "1", "2"))
        self.assertIn("a place is two numbers", self.refused("point", "--at", "nan", "2"))
        self.assertIn("between 1 and 30 seconds", self.refused("point", "note-1", "--seconds", "31"))
        self.assertIn("at most 100 seconds", self.refused("point", *["note-1"] * 20))
        self.assertEqual(self.pointers(), [])

    def test_nobody_is_there(self):
        self.enter()
        for client in ("anna", "stefan"):
            self.room.handle(client, [{"type": "leave"}], VERSION)
        self.until(lambda: self.ok("read")["people"] == [])
        self.assertIn("nobody else is in the room", self.refused("point", "note-1"))

    def test_deleted_before_its_turn(self):
        self.enter()
        self.stefan({"add": {**NOTE, "id": "note-2", "x": 3000}})
        command = self.pointing("note-1", "note-2", "--seconds", "1")
        self.stefan({"remove": "note-2"})
        out, _ = command.communicate(timeout=20)
        self.assertEqual(json.loads(out)["pointed_at"], [{"object": "note-1", "outside_the_view_of": []}, {"object": "note-2", "no_longer_on_the_board": True}])
        self.ends()
        self.assertLess(max(e["pointer"]["x"] for e in self.pointers() if e["pointer"]), 1000)

    def test_reading_and_pointing_again_meanwhile(self):
        self.enter()
        command = self.pointing("note-1", "--seconds", "20")
        self.assertEqual(len(self.ok("read")["objects"]), 2)
        self.assertIn("pointing at something already", self.refused("point", "note-1"))
        sent = len(self.pointers())
        self.until(lambda: len(self.pointers()) > sent)
        self.assertIsNone(command.poll())

    def test_what_others_change_while_the_agent_points(self):
        self.enter()
        self.ok("read")
        command = self.pointing("note-1", "--seconds", "3")
        self.stefan({"set": "note-1", "props": {"x": 40}})
        during = self.ok("read", "--changes")
        self.assertEqual([(c["id"], c["by"], c["props"]) for c in during["changed"]], [("note-1", "Stefan", {"x": 40})])
        self.stefan({"set": "note-1", "props": {"text": "Dinner"}})
        self.assertIsNone(command.poll())
        out, _ = command.communicate(timeout=20)
        self.assertEqual([shown["object"] for shown in json.loads(out)["pointed_at"]], ["note-1"])
        # Pointing is no read, and changes nothing itself.
        after = self.ok("read", "--changes")
        self.assertEqual([(c["by"], c["props"]) for c in after["changed"]], [("Stefan", {"text": "Dinner"})])
        self.ok("point", "note-1", "--seconds", "1")
        self.assertEqual(self.ok("read", "--changes"), {"people": after["people"], "added": [], "changed": [], "removed": []})

    def test_who_does_not_see_it(self):
        self.stefan({"add": {**NOTE, "id": "note-2", "x": 9000}})
        self.enter()
        # Another agent has no view, and nobody asks it to look.
        self.addCleanup(self.room.join("other", "Codex (AI)", VERSION).end)
        self.looks("anna", x=9000)
        self.assertEqual(self.ok("point", "note-1", "note-2", "--seconds", "1"), {
            "pointed_at": [{"object": "note-1", "outside_the_view_of": ["Anna"]}, {"object": "note-2", "outside_the_view_of": []}],
            "view_not_known_of": ["Stefan"],
        })

    def interrupted(self, how: int) -> None:
        self.enter()
        command = self.pointing("note-1", "--seconds", "20")
        command.send_signal(how)
        command.communicate(timeout=10)
        pieces = self.ends()["laser"]
        self.assertTrue(pieces and all(piece.get("dropped") for piece in pieces))
        self.assertIn("Claude (AI)", self.names())
        # And it can point again at once.
        self.ok("point", "note-1", "--seconds", "1")

    def test_killed(self):
        self.interrupted(signal.SIGTERM)

    @unittest.skipIf(sys.platform == "win32", "Windows sends no Ctrl+C to one process")
    def test_ctrl_c(self):
        before = signal.signal(signal.SIGINT, signal.default_int_handler)
        self.addCleanup(signal.signal, signal.SIGINT, before)
        self.interrupted(signal.SIGINT)

    def test_leave_while_pointing(self):
        joined = self.enter()
        command = self.pointing("note-1", "--seconds", "20")
        self.ok("leave")
        _, errors = command.communicate(timeout=10)
        self.assertIn("broken off", errors)
        self.assertEqual(joined.wait(10), 0)
        self.until(lambda: self.heard[-1][1]["type"] == "left")

    def test_the_join_is_stopped(self):
        joined = self.enter()
        self.pointing("note-1", "--seconds", "20")
        joined.terminate()
        if sys.platform != "win32":  # there it ends without a chance to say so
            self.until(lambda: self.heard[-1][1]["type"] == "left")


if __name__ == "__main__":
    unittest.main()
