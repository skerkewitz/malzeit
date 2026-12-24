"""Frames in frames: the cases in testdata/frames/, which web/tests/frame-cases.test.ts runs against the
app as well, and what the tool does with them."""

from __future__ import annotations

import json
import unittest
from typing import Any

from tests import ROOT

from board import Refused, apply_patches, contents, frame_around, holders, in_order, prepare, relative_to, shown, steps_of, taking_back
from objects import decode_points, encode_points

CASES = json.loads((ROOT / "testdata" / "frames" / "cases.json").read_text(encoding="utf-8"))


def frame(name: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "frame", "x": 0, "y": 0, "w": 400, "h": 300, "name": name, **more}


def note(name: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "note", "x": 0, "y": 0, "w": 200, "h": 200, "text": "", "color": "#ffec99", **more}


class CasesTest(unittest.TestCase):
    def test_every_shared_case(self):
        for case in CASES:
            with self.subTest(case=case["name"]):
                self.assertEqual(holders(case["objects"]), case["held"])
                for name, held in case["contents"].items():
                    self.assertEqual(contents(case["objects"], name), set(held), name)
                self.assertEqual([o["id"] for o in in_order(case["objects"])], case["drawn"])

    def test_a_very_deep_nesting(self):
        board = [frame("%05d" % i, frame="%05d" % (i + 1), layer=True) for i in range(3000)]
        self.assertEqual(len(in_order(board)), 3000)
        self.assertEqual(len(contents(board, "02999")), 2999)


class ChangeTest(unittest.TestCase):
    def test_a_frame_goes_into_a_frame(self):
        prepared = prepare([frame("outer")], [{"add": {"id": "in", "type": "frame", "x": 10, "y": 10, "w": 90, "h": 90, "name": "Inner", "frame": "outer"}}])
        self.assertEqual(prepared.patches[0]["add"]["frame"], "outer")

    def test_no_frame_goes_into_itself_or_what_it_holds(self):
        board = [frame("a"), frame("b", frame="a"), frame("c", frame="b")]
        for name, into in (("a", "a"), ("a", "c"), ("b", "c")):
            with self.assertRaisesRegex(Refused, "a frame that it holds"):
                prepare(board, [{"set": name, "props": {"frame": into}}])
        self.assertTrue(prepare(board, [{"set": "c", "props": {"frame": "a"}}]).patches)

    def test_a_circle_two_people_made_does_not_stop_other_changes(self):
        board = [frame("a", frame="b"), frame("b", frame="a")]
        self.assertTrue(prepare(board, [{"set": "a", "props": {"name": "Lane"}}]).patches)

    def test_what_a_removed_frame_held_goes_to_the_frame_around_it(self):
        board = [frame("outer"), frame("inner", frame="outer"), note("n", frame="inner")]
        after = apply_patches(board, prepare(board, [{"remove": "inner"}]).patches)
        self.assertEqual(after, [frame("outer"), note("n", frame="outer")])
        patches, left = taking_back(after, steps_of(board, after))
        self.assertEqual((apply_patches(after, patches), left), (board, []))


def after(board: list[dict[str, Any]], asked: Any, **how: Any) -> dict[str, dict[str, Any]]:
    """The objects after the agent's list, by their id or the name they got in it."""
    prepared = prepare(board, asked, **how)
    names = {i: name for name, i in prepared.names.items()}
    return {names.get(o["id"], o["id"]): o for o in apply_patches(board, prepared.patches)}


def at(obj: dict[str, Any]) -> tuple[float, float]:
    return obj["x"], obj["y"]


def ends(obj: dict[str, Any]) -> tuple[float, ...]:
    return tuple(obj[k] for k in ("x1", "y1", "x2", "y2"))


def line(name: str, *places: float, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "connector", **dict(zip(("x1", "y1", "x2", "y2"), places)), "color": "#1e1e1e", "width": 2, **more}


def stroke(name: str, points: list[float], **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "stroke", "points": encode_points(points), "color": "#1e1e1e", "width": 3, **more}


LANE = [frame("f", x=1000, y=500), note("n", x=1010, y=510, frame="f"), note("free", x=7, y=8)]


class RelativeTest(unittest.TestCase):
    def test_every_place_counts_from_the_frame(self):
        inner = {k: v for k, v in frame("in", x=20, y=30, frame="f").items()}
        now = after(LANE, [
            {"add": inner, "relative": True},
            {"add": note("m", x=5, y=6, frame="in"), "relative": True},
            {"add": line("l", 0, 1, 2, 3, route="curve", via=[{"t": 0.5, "dx": 4, "dy": 5}], frame="f"), "relative": True},
            {"add": {"id": "s", "type": "stroke", "points": [0, 0, 10.5, 20], "frame": "in"}, "relative": True},
            {"add": note("board", x=5, y=6, frame="f")},
        ])
        self.assertEqual((at(now["in"]), at(now["m"]), at(now["board"])), ((1020, 530), (1025, 536), (5, 6)))
        self.assertEqual((ends(now["l"]), now["l"]["via"]), ((1000, 501, 1002, 503), [{"t": 0.5, "dx": 4, "dy": 5}]))
        self.assertEqual(decode_points(now["s"]["points"]), [1020, 530, 1030.5, 550])
        self.assertFalse(any("relative" in o for o in now.values()))

    def test_the_frame_after_the_patch_counts(self):
        board = [*LANE, frame("g", x=100, y=100)]
        self.assertEqual(at(after(board, [{"set": "n", "relative": True, "props": {"x": 1, "frame": "g"}}])["n"]), (101, 510))
        self.assertEqual(at(after(board, [{"set": "free", "relative": True, "props": {"x": 1, "y": 2, "frame": "g"}}])["free"]), (101, 102))

    def test_an_object_in_no_frame(self):
        for patch in (
            {"set": "free", "relative": True, "props": {"x": 1}},
            {"set": "n", "relative": True, "props": {"x": 1, "frame": None}},
            {"add": note("a"), "relative": True},
            {"add": note("a", frame="free"), "relative": True},
        ):
            with self.assertRaisesRegex(Refused, "0: its place is relative, but it is in no frame"):
                prepare(LANE, [patch, {"set": "n", "props": {"x": 3}}])
        with self.assertRaisesRegex(Refused, "add the frame first"):
            prepare([], [{"add": note("a", frame="late"), "relative": True}, {"add": frame("late")}])
        # Of two frames in each other the one with the lowest id is in none.
        circle = [frame("a", frame="b"), frame("b", frame="a", x=50)]
        with self.assertRaisesRegex(Refused, "in no frame"):
            prepare(circle, [{"set": "a", "relative": True, "props": {"x": 1}}])
        self.assertEqual(after(circle, [{"set": "b", "relative": True, "props": {"x": 1}}])["b"]["x"], 1)

    def test_relative_is_a_switch_of_add_and_set(self):
        with self.assertRaisesRegex(Refused, "true or false"):
            prepare(LANE, [{"set": "n", "relative": "yes", "props": {"x": 1}}])
        with self.assertRaisesRegex(Refused, "a patch is"):
            prepare(LANE, [{"remove": "n", "relative": True}])
        self.assertEqual(after(LANE, [{"set": "n", "relative": False, "props": {"x": 1}}])["n"]["x"], 1)
        with self.assertRaisesRegex(Refused, "x has to be a number"):
            prepare(LANE, [{"set": "n", "relative": True, "props": {"x": "1"}}])

    def test_what_is_read_goes_back_unchanged(self):
        board = [
            frame("f", x=100.1, y=-33.337), frame("g", x=0.7, y=1 / 3, frame="f"), note("n", x=0.1, y=1e-3 / 7, frame="g"), note("free", x=0.3),
            line("l", 0.1, 0.2, 0.3, 0.4, frame="g", start={"id": "n", "fx": 1, "fy": 0.5}), stroke("s", [89.7, 0.1, -5.3, 12.9], frame="f"),
        ]
        board[4].update(x1=200.1, y1=1e-3 / 7 + 100)
        held = {o["id"]: o for o in board}
        read = [relative_to(shown(o, held, True), frame_around(o, held, holders(board))) for o in board]
        self.assertEqual([o.get("relative") for o in read], [None, True, True, None, True, True])
        self.assertEqual(read[2]["x"], -0.6)
        back = [{"set": o["id"], **({"relative": True} if "relative" in o else {}), "props": {k: v for k, v in o.items() if k not in ("id", "type", "relative")}} for o in read]
        self.assertEqual(list(after(board, back).values()), board)
        ink = relative_to(shown(board[5], held, False), board[0])
        self.assertEqual((ink["points"], ink["x"]), (2, round(-5.3 - 100.1, 6)))

    def test_with_a_free_place(self):
        view = {"x": 5000, "y": 5000, "w": 1000, "h": 1000}
        new = [{"add": frame("new", x=0, y=0)}, {"add": note("a", x=10, y=20, frame="new"), "relative": True}, {"add": note("b", x=1, y=2, frame="f"), "relative": True}]
        now = after(LANE, new, free=True, view=view)
        self.assertEqual((at(now["new"]), at(now["a"]), at(now["b"])), ((5300, 5350), (5310, 5370), (1001, 502)))
        with self.assertRaisesRegex(Refused, "3: --free moves only new objects"):
            prepare(LANE, [*new, {"set": "free", "relative": True, "props": {"x": 1, "frame": "new"}}], view, True)


NESTED = [
    frame("f"), frame("g", x=50, y=50, frame="f"), note("n", x=60, y=60, frame="g"), note("locked", x=5, y=5, frame="f", locked=True),
    note("out", x=900, y=0), line("l", 200, 100, 900, 100, frame="f", start={"id": "n", "fx": 1, "fy": 0.5}, end={"id": "out", "fx": 0, "fy": 0.5}),
    stroke("s", [1, 2, 3, 4], frame="g"),
]


class MoveTest(unittest.TestCase):
    def test_a_frame_takes_what_it_holds_through_all_levels(self):
        now = after(NESTED, [{"set": "f", "props": {"x": 100, "y": 10}}])
        self.assertEqual([at(now[i]) for i in ("f", "g", "n", "out")], [(100, 10), (150, 60), (160, 70), (900, 0)])
        self.assertEqual((at(now["locked"]), now["locked"]["locked"]), ((105, 15), True))
        self.assertEqual(ends(now["l"]), (360, 170, 900, 100))
        self.assertEqual(decode_points(now["s"]["points"]), [101, 12, 103, 14])

    def test_its_size_alone_moves_nothing(self):
        for props in ({"w": 900, "h": 900}, {"x": 0, "y": 0, "h": 900}, {"name": "Lane"}):
            self.assertEqual([p["set"] for p in prepare(NESTED, [{"set": "f", "props": props}]).patches], ["f"])

    def test_a_locked_frame_goes_along_and_is_not_moved_itself(self):
        board = [frame("f"), frame("g", x=50, frame="f", locked=True), note("n", x=60, frame="g")]
        now = after(board, [{"set": "f", "props": {"x": 5}}])
        self.assertEqual([now[i]["x"] for i in "fgn"], [5, 55, 65])
        with self.assertRaisesRegex(Refused, "locked"):
            prepare(board, [{"set": "g", "props": {"x": 5}}])

    def test_a_place_of_its_own_counts_wherever_it_stands_in_the_list(self):
        move = {"set": "f", "props": {"x": 100, "y": 10}}
        for own, places in (
            ({"set": "n", "props": {"x": 500, "y": 600}}, {"g": (150, 60), "n": (500, 600)}),
            ({"set": "n", "props": {"x": 500}}, {"g": (150, 60), "n": (500, 70)}),
            ({"set": "g", "props": {"x": 500, "y": 600}}, {"g": (500, 600), "n": (510, 610)}),
            ({"set": "n", "relative": True, "props": {"x": 1, "y": 2}}, {"g": (150, 60), "n": (151, 62)}),
            ({"set": "g", "relative": True, "props": {"x": 1, "y": 2}}, {"g": (101, 12), "n": (111, 22)}),
        ):
            for asked in ([move, own], [own, move]):
                with self.subTest(asked=asked):
                    now = after(NESTED, asked)
                    self.assertEqual({i: at(now[i]) for i in places}, places)

    def test_what_the_frame_holds_at_its_place_in_the_list(self):
        out, move = {"set": "n", "props": {"frame": None}}, {"set": "g", "props": {"x": 60}}
        self.assertEqual(after(NESTED, [out, move])["n"]["x"], 60)
        self.assertEqual(after(NESTED, [move, out])["n"]["x"], 70)
        now = after(NESTED, [move, {"add": note("new", x=1, frame="g")}, {"set": "g", "props": {"x": 100}}, {"remove": "n"}])
        self.assertEqual((now["new"]["x"], decode_points(now["s"]["points"]), "n" in now), (1, [51, 2, 53, 4], False))

    def test_what_goes_along_is_sent_once_and_whole(self):
        patches = prepare(NESTED, [{"set": "f", "props": {"x": 100}}, {"set": "f", "props": {"y": 10}}]).patches
        self.assertEqual([p["props"] for p in patches if p["set"] == "n"], [{"x": 160, "y": 70, "w": 200, "h": 200}])

    def test_taking_it_back(self):
        board = [*NESTED, note("a", frame="f", groups=["k"]), note("b", frame="f", groups=["k"], locked=True)]
        now = list(after(board, [{"set": "f", "props": {"x": 100, "y": 10}}]).values())
        patches, left = taking_back(now, steps_of(board, now))
        self.assertEqual((apply_patches(now, patches), left), (board, []))


if __name__ == "__main__":
    unittest.main()
