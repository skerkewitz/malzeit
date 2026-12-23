"""Frames in frames: the cases in testdata/frames/, which web/tests/frame-cases.test.ts runs against the
app as well, and what the tool does with them."""

from __future__ import annotations

import json
import unittest
from typing import Any

from tests import ROOT

from board import Refused, apply_patches, contents, holders, in_order, prepare, steps_of, taking_back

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


if __name__ == "__main__":
    unittest.main()
