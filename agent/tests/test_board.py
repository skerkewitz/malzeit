"""What a change of the agent does to a board, without a room (room-agent spec)."""

from __future__ import annotations

import json
import re
import unittest
from typing import Any

from tests import ROOT, TOOL
from tests.server_cases import expand

from board import Refused, apply_patches, in_order, locked_ids, prepare, steps_of, taking_back
from objects import encode_points

ROOMS = ROOT / "testdata" / "rooms" / "changes"


def box(name: str, x: float = 0, y: float = 0, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "shape", "shape": "rect", "x": x, "y": y, "w": 100, "h": 60, "color": "#1e1e1e", "width": 2, **more}


def note(name: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "note", "x": 0, "y": 0, "w": 200, "h": 200, "text": "Lunch", "color": "#ffec99", **more}


def changed(board: list[dict[str, Any]], asked: Any, **how: Any) -> tuple[list[dict[str, Any]], dict[str, str]]:
    """The board after the agent's list, and the ids its new objects got."""
    prepared = prepare(board, asked, **how)
    return apply_patches(board, prepared.patches), prepared.names


def find(board: list[dict[str, Any]], object_id: str) -> dict[str, Any]:
    return next(o for o in board if o["id"] == object_id)


class ApplyTest(unittest.TestCase):
    def test_ends_with_the_board_of_each_shared_case(self):
        for path in sorted(ROOMS.glob("*.json")):
            for case in expand(json.loads(path.read_text(encoding="utf-8"))):
                with self.subTest(file=path.name, case=case["name"]):
                    board = case["board"]
                    for change in case["changes"]:
                        if "refused" not in change:
                            board = apply_patches(board, change["patches"])
                    self.assertEqual(board, case["board_after"])

    def test_objects_are_read_in_the_order_they_are_drawn(self):
        frame = {"id": "f", "type": "frame", "x": 0, "y": 0, "w": 9, "h": 9, "name": ""}
        board = [box("top", order="a1"), {"id": "grid", "type": "grid", "on": True, "step": 40}, box("a"), {"id": "palette", "type": "palette", "#e03131": False}, box("low", order="Zz"), box("b"), frame]
        self.assertEqual([o["id"] for o in in_order(board)], ["f", "low", "a", "b", "top"])


class PrepareTest(unittest.TestCase):
    def refused(self, board: list[dict[str, Any]], asked: Any) -> str:
        with self.assertRaises(Refused) as caught:
            prepare(board, asked)
        return str(caught.exception)

    def test_side_by_side(self):
        board, names = changed([], [
            {"add": {"type": "connector", "start": "a", "end": "b", "endHead": "arrow"}},
            {"add": {k: v for k, v in box("a").items() if k not in ("color", "width")}},
            {"add": box("b", x=300, color="red")},
        ])
        line = find(board, names["#0"])
        self.assertEqual((line["x1"], line["y1"], line["x2"], line["y2"]), (100, 30, 300, 30))
        self.assertEqual(line["start"], {"id": names["a"], "fx": 1, "fy": 0.5})
        self.assertEqual(line["end"], {"id": names["b"], "fx": 0, "fy": 0.5})
        self.assertEqual(find(board, names["b"])["color"], "#e03131")

    def test_an_end_goes_to_the_place_it_is_given(self):
        board, names = changed([box("a"), box("b", y=300)], [{"add": {"type": "connector", "start": {"id": "a", "fx": 0, "fy": 1}, "end": "b"}}])
        line = find(board, names["#0"])
        self.assertEqual((line["x1"], line["y1"], line["x2"], line["y2"]), (0, 60, 50, 300))

    def test_an_end_can_be_drawn_at_its_place(self):
        ends = {"start": {"id": "a", "exact": True}, "end": {"id": "b", "fx": 0.3, "fy": 0.5, "exact": True}}
        board, names = changed([box("a"), box("b", y=300)], [{"add": {"type": "connector", **ends}}])
        line = find(board, names["#0"])
        self.assertEqual(line["start"], {"id": "a", "fx": 0.5, "fy": 1, "exact": True})
        self.assertEqual((line["x2"], line["y2"], line["end"]["exact"]), (30, 330, True))
        self.assertIn("exact", self.refused([box("a")], [{"add": {"type": "connector", "x1": 0, "y1": 0, "x2": 9, "y2": 9, "end": {"id": "a", "exact": 1}}}]))

    def test_an_end_sticks_to_a_frame_and_not_to_a_line(self):
        frame = {"id": "f", "type": "frame", "x": 300, "y": 0, "w": 100, "h": 60, "name": "Lane"}
        line = {"id": "l", "type": "connector", "x1": 0, "y1": 0, "x2": 9, "y2": 9, "color": "#1e1e1e", "width": 2}
        board, names = changed([box("a"), frame], [{"add": {"type": "connector", "start": "a", "end": "f"}}])
        self.assertEqual(find(board, names["#0"])["x2"], 300)
        self.assertIn("end cannot stick to a connector", self.refused([box("a"), line], [{"add": {"type": "connector", "start": "a", "end": "l"}}]))

    def test_an_unknown_colour_and_a_missing_size(self):
        shape = box("a")
        del shape["h"]
        text = self.refused([], [{"add": shape}, {"add": note("n", color="teal")}])
        self.assertIn("0: h is missing", text)
        self.assertIn("1: color has to be one of yellow, orange, pink, purple, blue, green, or #rrggbb", text)

    def test_a_misspelt_property(self):
        text = self.refused([box("a")], [{"set": "a", "props": {"colour": "red"}}])
        self.assertIn('a shape has no "colour"; it can have shape, x, y', text)

    def test_a_polygon_and_its_corners(self):
        triangle = {**box("t"), "shape": "polygon", "corners": [[0.5, 0], [1, 1], [0, 1]]}
        board, names = changed([], [{"add": triangle}])
        self.assertEqual(find(board, names["t"])["corners"], triangle["corners"])
        self.assertIn("corners is missing", self.refused([], [{"add": {**box("t"), "shape": "polygon"}}]))
        self.assertIn("corners has to be a list of 3 to 100", self.refused([], [{"add": {**triangle, "corners": [[0, 0], [1, 1]]}}]))

    def test_every_mistake_is_told_with_its_place(self):
        text = self.refused([], [{"add": box("a", shape="star")}, {"remove": "nobody"}, {"move": "a"}, 5, {"add": box("a")}])
        for at, part in enumerate(["shape has to be one of rect", "no object", "a patch is", "a patch is", "taken"]):
            self.assertRegex(text, r"(?m)^  %d: .*%s" % (at, part))

    def test_no_list_is_no_change(self):
        for asked in (None, {}, [], "a"):
            self.assertIn("at least one", self.refused([], asked))

    def test_an_ambiguous_id(self):
        board = [box("3f2a"), box("3f9b")]
        self.assertIn("more than one object", self.refused(board, [{"set": "3f", "props": {"x": 1}}]))
        self.assertEqual(find(changed(board, [{"set": "3f2", "props": {"x": 1}}])[0], "3f2a")["x"], 1)

    def test_the_short_id_of_the_inspector(self):
        board = [box("3f2a91bc-5d1e-4c07-9a3b-0e6f7d8c9b1a"), box("3f2a91bd-5d1e-4c07-9a3b-0e6f7d8c9b1a")]
        after = changed(board, [{"set": "3f2a91bc", "props": {"color": "green"}}])[0]
        self.assertEqual([o["color"] for o in after], ["#2f9e44", "#1e1e1e"])

    def test_a_whole_id_wins_over_a_longer_one(self):
        self.assertEqual([o["id"] for o in changed([box("a"), box("ab")], [{"remove": "a"}])[0]], ["ab"])

    def test_a_name_of_an_earlier_change(self):
        frame = {"id": "f0", "type": "frame", "x": 0, "y": 0, "w": 900, "h": 900, "name": "Lane"}
        known = {"web": "a1", "lane": "f0"}
        after, names = changed([box("a1"), box("b2", x=300), frame], [
            {"set": "web", "props": {"y": 40, "frame": "lane"}},
            {"add": {"type": "connector", "start": "web", "end": {"id": "b2", "fx": 0, "fy": 0}, "frame": "lane"}},
        ], known=known)
        self.assertEqual((find(after, "a1")["y"], find(after, "a1")["frame"]), (40, "f0"))
        line = find(after, names["#1"])
        self.assertEqual((line["start"]["id"], line["frame"]), ("a1", "f0"))
        self.assertEqual([o["id"] for o in changed([box("a1"), box("b2")], [{"remove": "web"}], known=known)[0]], ["b2"])

    def test_what_a_name_wins_over(self):
        board = [box("a1"), box("abc9"), box("whole")]
        known = {"abc": "a1", "whole": "a1"}
        self.assertEqual(find(changed(board, [{"set": "abc", "props": {"x": 7}}], known=known)[0], "a1")["x"], 7)
        self.assertEqual(find(changed(board, [{"set": "whole", "props": {"x": 7}}], known=known)[0], "whole")["x"], 7)

    def test_a_name_whose_object_is_gone(self):
        # "abc" is also the start of an id, which the name must not fall back to.
        for patch in ({"set": "abc", "props": {"x": 1}}, {"remove": "abc"}, {"add": {"type": "connector", "start": "abc", "end": "abc9"}}):
            with self.assertRaisesRegex(Refused, "you named 'abc' is no longer on the board"):
                prepare([box("abc9")], [patch], known={"abc": "a1"})

    def test_one_list_replaces_an_object_by_its_name(self):
        after, names = changed([box("a1"), box("b2", x=300)], [
            {"set": "web", "props": {"text": "old"}}, {"remove": "web"}, {"add": box("web", y=200)}, {"set": "web", "props": {"text": "new"}},
            {"add": {"type": "connector", "start": "web", "end": "b2"}},
        ], known={"web": "a1"})
        self.assertEqual([o["id"] for o in after], ["b2", names["web"], names["#4"]])
        self.assertEqual((find(after, names["web"])["text"], find(after, names["#4"])["start"]["id"]), ("new", names["web"]))

    def test_an_objects_id_and_type_stay(self):
        self.assertIn("cannot be changed", self.refused([box("a")], [{"set": "a", "props": {"type": "note"}}]))

    def test_a_picture_has_to_be_there(self):
        image = {"id": "i", "type": "image", "x": 0, "y": 0, "w": 9, "h": 9, "picture": "sha256-" + "a" * 64}
        self.assertEqual(len(changed([image], [{"add": {**image, "id": "copy"}}])[0]), 2)
        self.assertIn("does not have this picture", self.refused([], [{"add": image}]))

    def test_a_locked_object(self):
        board = [box("a", locked=True), box("b")]
        for patch in ({"set": "a", "props": {"x": 5}}, {"remove": "a"}):
            self.assertIn("locked", self.refused(board, [patch]))
        after = find(changed(board, [{"set": "a", "props": {"x": 5, "locked": None}}])[0], "a")
        self.assertEqual((after["x"], "locked" in after), (5, False))

    def test_a_lock_holds_for_the_whole_group(self):
        board = [box("a", groups=["g"], locked=True), box("b", groups=["g", "h"]), box("c", groups=["h"]), box("d")]
        self.assertEqual(locked_ids(board), {"a", "b", "c"})
        self.assertIn("grouped", self.refused(board, [{"set": "c", "props": {"x": 5}}]))
        changed(board, [{"set": "a", "props": {"locked": None}}, {"set": "c", "props": {"x": 5}}])

    def test_a_new_place_travels_whole(self):
        self.assertEqual(prepare([box("a")], [{"set": "a", "props": {"x": 7}}]).patches, [{"set": "a", "props": {"h": 60, "w": 100, "x": 7, "y": 0}}])
        self.assertEqual(prepare([box("a")], [{"set": "a", "props": {"text": "Hi"}}]).patches, [{"set": "a", "props": {"text": "Hi"}}])

    def test_what_a_newer_malzeit_left_does_not_hinder_a_change(self):
        board = [box("a", glow=1)]
        self.assertEqual(find(changed(board, [{"set": "a", "props": {"x": 7}}])[0], "a")["glow"], 1)

    def test_an_object_added_and_removed_in_one_list_is_never_sent(self):
        self.assertEqual(prepare([box("b")], [{"add": box("a")}, {"set": "a", "props": {"x": 1}}, {"remove": "a"}, {"remove": "b"}]).patches, [{"remove": "b"}])

    def test_new_objects_lie_on_top_in_the_order_of_the_list(self):
        board, names = changed([box("old", order="a1")], [{"add": box(str(i))} for i in range(70)])
        self.assertEqual([o["id"] for o in in_order(board)], ["old", *names.values()])

    def test_points_go_as_the_compact_text(self):
        board, names = changed([], [{"add": {"type": "stroke", "points": [0, 0, 10, 5.5]}}])
        self.assertEqual(find(board, names["#0"])["points"], encode_points([0, 0, 10, 5.5]))


class FreePlaceTest(unittest.TestCase):
    TWO = (
        {"add": box("a", x=0, y=0)}, {"add": box("b", x=0, y=100)},
        {"add": {"type": "connector", "start": "a", "end": "b"}},
    )

    def test_next_to_what_stefan_sees(self):
        board = [note("n1", x=0, y=0), note("n2", x=250, y=0)]
        after, names = changed(board, list(self.TWO), view={"x": -100, "y": -100, "w": 800, "h": 500}, free=True)
        a, b, line = (find(after, names[n]) for n in ("a", "b", "#2"))
        self.assertGreaterEqual(a["x"], 450 + 60)
        self.assertEqual((b["x"] - a["x"], b["y"] - a["y"]), (0, 100))
        self.assertEqual((line["x1"], line["y1"]), (a["x"] + 50, a["y"] + 60))

    def test_in_the_middle_of_an_empty_view(self):
        after, names = changed([], list(self.TWO), view={"x": 1000, "y": 1000, "w": 500, "h": 560}, free=True)
        self.assertEqual((find(after, names["a"])["x"], find(after, names["a"])["y"]), (1200, 1200))

    def test_without_a_view_beside_the_board(self):
        after, names = changed([note("n", x=0, y=40)], list(self.TWO), free=True)
        self.assertEqual((find(after, names["a"])["x"], find(after, names["a"])["y"]), (260, 40))

    def test_handwriting_is_in_the_way_too(self):
        stroke = {"id": "s", "type": "stroke", "points": encode_points([0, 0, 500, 300]), "color": "#1e1e1e", "width": 3}
        after, names = changed([stroke], list(self.TWO), view={"x": 0, "y": 0, "w": 500, "h": 300}, free=True)
        self.assertGreaterEqual(find(after, names["a"])["x"], 560)


class TakingBackTest(unittest.TestCase):
    def back(self, before: Any, asked: Any, since: Any = ()) -> tuple[list[dict[str, Any]], list[str]]:
        """The board after the agent's list, `since` by somebody else, and taking the list back."""
        mine = apply_patches(before, prepare(before, asked).patches)
        now = apply_patches(mine, list(since))
        patches, left = taking_back(now, steps_of(before, mine))
        return apply_patches(now, patches), left

    def test_undo_a_drawing(self):
        self.assertEqual(self.back([box("a")], [{"add": box(str(i))} for i in range(10)]), ([box("a")], []))

    def test_stefan_wrote_in_the_note_since(self):
        asked = [{"set": "n", "props": {"text": "Dinner", "color": "pink"}}]
        board, left = self.back([note("n")], asked, [{"set": "n", "props": {"text": "Breakfast"}}])
        self.assertEqual(board, [note("n", text="Breakfast")])
        self.assertEqual(left, ["n: text changed since"])

    def test_an_object_moved_since_stays_there(self):
        board, _ = self.back([note("n")], [{"set": "n", "props": {"x": 50, "color": "pink"}}], [{"set": "n", "props": {"x": 50, "y": 9}}])
        self.assertEqual(board, [note("n", x=50, y=9)])

    def test_undo_a_removal(self):
        board = [box(i) for i in "abcdef"]
        self.assertEqual(self.back(board, [{"remove": "b"}, {"remove": "c"}, {"remove": "e"}]), (board, []))

    def test_an_object_deleted_or_locked_since_stays_so(self):
        asked = [{"set": "a", "props": {"x": 5}}, {"set": "b", "props": {"x": 5}}]
        board, left = self.back([box("a"), box("b")], asked, [{"remove": "a"}, {"set": "b", "props": {"locked": True}}])
        self.assertEqual(board, [box("b", x=5, locked=True)])
        self.assertEqual(left, ["a: deleted since", "b: locked since"])

    def test_a_polygon_moved_since_gets_its_corners_back(self):
        triangle = {**box("t"), "shape": "polygon", "corners": [[0.5, 0], [1, 1], [0, 1]]}
        asked = [{"set": "t", "props": {"shape": "rect", "corners": None}}]
        self.assertEqual(self.back([triangle], asked, [{"set": "t", "props": {"x": 50}}]), ([{**triangle, "x": 50}], []))

    def test_a_property_the_agent_added_goes_again(self):
        self.assertEqual(self.back([note("n")], [{"set": "n", "props": {"markdown": True}}]), ([note("n")], []))


class SkillTest(unittest.TestCase):
    def test_every_example_in_the_skill_is_a_change_the_tool_takes(self):
        examples = re.findall(r"```json\n(.*?)```", (TOOL / "SKILL.md").read_text(encoding="utf-8"), re.S)
        self.assertGreater(len(examples), 3)
        board = [note("3f2a77"), box("91bc02"), {"id": "f00d", "type": "frame", "x": 0, "y": 0, "w": 400, "h": 300, "name": "Lane"}, {"id": "ca5e", "type": "frame", "x": 0, "y": 500, "w": 400, "h": 300, "name": "Below"}]
        for example in examples:
            with self.subTest(example=example[:60]):
                changed(board, json.loads(example))


if __name__ == "__main__":
    unittest.main()
