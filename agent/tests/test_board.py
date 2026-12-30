"""What a change of the agent does to a board, without a room (room-agent spec)."""

from __future__ import annotations

import json
import random
import re
import unittest
from typing import Any

from tests import ROOT, TOOL
from tests.server_cases import expand

from board import Refused, apply_patches, in_order, left_after_undo, left_by_agent, locked_ids, prepare, steps_of, taking_back
from objects import box_of, encode_points
from pictures import Picture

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


def applied_to_a_list(board: list[dict[str, Any]], patches: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """What `apply_patches` must come to, worked out with one plain list."""
    out = list(board)
    for patch in patches:
        name = patch["add"]["id"] if "add" in patch else patch.get("remove", patch.get("set"))
        at = next((i for i, o in enumerate(out) if o["id"] == name), None)
        if "add" in patch:
            if at is None:
                out.insert(patch.get("index", len(out)), patch["add"])
        elif at is None:
            continue
        elif "remove" in patch:
            del out[at]
        else:
            left = {k: v for k, v in out[at].items() if k not in patch["props"]}
            out[at] = {**left, **{k: v for k, v in patch["props"].items() if v is not None}}
    return out


class CountedId(str):
    """An id that counts how often one is compared with another."""

    compared = 0

    __hash__ = str.__hash__

    def __eq__(self, other: object) -> bool:
        CountedId.compared += 1
        return str.__eq__(self, other)


class ApplyTest(unittest.TestCase):
    def test_random_patches_do_what_they_do_to_a_plain_list(self):
        rnd = random.Random(570)
        for turn in range(120):
            size = rnd.choice((0, 1, 5, 300, 1500))
            board = [note(f"o{i}") for i in range(size)]
            was = json.loads(json.dumps(board))
            # More names than objects, so that some patches do not apply and some ids come back.
            names = [f"o{i}" for i in range(size + 8)]
            likely = rnd.choice(((6, 2, 1), (2, 6, 1), (1, 1, 1)))
            patches: list[dict[str, Any]] = []
            for step in range(rnd.choice((3, 40, 900))):
                name, kind = rnd.choice(names), rnd.choices(("add", "remove", "set"), likely)[0]
                if kind == "add":
                    if rnd.random() < 0.5:
                        name = f"new{step}"
                    patch: dict[str, Any] = {"add": note(name, text=str(step))}
                    where = rnd.choice(("none", "any", "one place"))
                    if where != "none":
                        patch["index"] = rnd.randint(-size - 9, size + 9) if where == "any" else size // 2
                    patches.append(patch)
                elif kind == "remove":
                    patches.append({"remove": name})
                else:
                    patches.append({"set": name, "props": {"x": step, "color": rnd.choice((None, "#ffffff"))}})
            with self.subTest(turn=turn, size=size, patches=len(patches)):
                self.assertEqual(apply_patches(board, patches), applied_to_a_list(board, patches))
                self.assertEqual(board, was)

    def test_an_index_means_what_it_means_in_a_list(self):
        for size in (0, 1, 3, 600):
            board = [note(f"o{i}") for i in range(size)]
            for index in (-size - 5, -size, -1, 0, 1, size - 1, size, size + 5):
                # Many patches are applied in another way than a few; these others do not apply.
                for others in (0, 50):
                    with self.subTest(size=size, index=index, others=others):
                        ids = [o["id"] for o in board]
                        ids.insert(index, "new")
                        patches = [{"remove": "nobody"}] * others + [{"add": note("new"), "index": index}]
                        self.assertEqual([o["id"] for o in apply_patches(board, patches)], ids)

    def test_replacing_a_full_board_searches_little_for_each_object(self):
        """Counted and not timed, so that the speed of the machine does not matter. Searching the
        whole board takes 1000 to 2000 comparisons for each object, and one when the first always goes."""
        size = 4000
        board = [note(CountedId(f"o{i}")) for i in range(size)]
        forward = list(range(size))
        mixed = random.Random(570).sample(forward, size)
        for name, order in (("first to last", forward), ("last to first", forward[::-1]), ("random", mixed)):
            # Ids made anew, as those of a message are: the same object would be found without comparing.
            removes = [{"remove": CountedId(f"o{i}")} for i in order]
            adds = [{"add": note(CountedId(f"new{i}")), "index": i} for i in order]
            in_place = [patch for pair in zip(removes, adds) for patch in pair]
            for how, patches in (("all removed, then added", removes + [{"add": a["add"]} for a in adds]), ("each in its place", in_place)):
                with self.subTest(order=name, how=how):
                    CountedId.compared = 0
                    after = apply_patches(board, patches)
                    self.assertLess(CountedId.compared / size, 520)
                    self.assertEqual(len(after), size)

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
        self.assertIn("1: color has to be one of yellow, orange, pink, purple, blue, green, black, red, grey, or #rrggbb", text)

    def test_colours_by_their_names_in_an_add_and_a_set(self):
        grid = {"kind": "squares", "step": 40, "opacity": 0.2, "color": "red"}
        board, names = changed([box("a")], [
            {"add": box("b", color="purple", fill="yellow", textColor="red")}, {"set": "a", "props": {"textColor": "blue", "fill": "blue"}},
            {"add": note("n", color="grey")}, {"add": {"id": "f", "type": "frame", "x": 0, "y": 0, "w": 9, "h": 9, "name": "", "grids": [grid]}},
        ])
        a, b = find(board, "a"), find(board, names["b"])
        self.assertEqual((b["color"], b["fill"], b["textColor"]), ("#d0bfff", "#ffec99", "#e03131"))
        self.assertEqual((a["textColor"], a["fill"]), ("#1971c2", "#a5d8ff"))
        self.assertEqual(find(board, names["n"])["color"], "#868e96")
        self.assertEqual(find(board, names["f"])["grids"], [{**grid, "color": "#e03131"}])
        self.assertIn("textColor has to be one of black, red, blue", self.refused(board, [{"set": "a", "props": {"textColor": "teal"}}]))

    def test_a_misspelt_property(self):
        text = self.refused([box("a")], [{"set": "a", "props": {"colour": "red"}}])
        self.assertIn('a shape has no "colour"; it can have shape, x, y', text)

    def test_a_polygon_and_its_corners(self):
        triangle = {**box("t"), "shape": "polygon", "corners": [[0.5, 0], [1, 1], [0, 1]]}
        board, names = changed([], [{"add": triangle}])
        self.assertEqual(find(board, names["t"])["corners"], triangle["corners"])
        self.assertIn("corners is missing", self.refused([], [{"add": {**box("t"), "shape": "polygon"}}]))
        self.assertIn("corners has to be a list of 3 to 100", self.refused([], [{"add": {**triangle, "corners": [[0, 0], [1, 1]]}}]))

    def test_a_polygon_with_smooth_corners(self):
        drop = {**box("t"), "shape": "polygon", "corners": [[0.5, 0], [1, 1], [0, 1]], "smooth": [1, 2]}
        board, names = changed([], [{"add": drop}])
        self.assertEqual(find(board, names["t"])["smooth"], [1, 2])
        self.assertIn("smooth has to be a list of the places in corners", self.refused([], [{"add": {**drop, "smooth": True}}]))

    def test_the_angle_of_an_image_and_what_sticks_to_it(self):
        image = {"id": "i", "type": "image", "x": 0, "y": 0, "w": 200, "h": 100, "picture": "sha256-" + "ab" * 32}
        line = {"id": "l", "type": "connector", "x1": 200, "y1": 50, "x2": 500, "y2": 50, "start": {"id": "i", "fx": 1, "fy": 0.5}, "color": "#1e1e1e", "width": 2}
        board, names = changed([image, line, box("b", y=400)], [
            {"set": "i", "props": {"angle": 90}}, {"set": "l", "props": {"y2": 60}}, {"add": {"type": "connector", "start": "i", "end": "b"}},
        ])
        self.assertEqual(find(board, "i"), {**image, "angle": 90})
        self.assertEqual((find(board, "l")["x1"], find(board, "l")["y1"]), (100, 150))
        # Its lower side on the board is its right one.
        self.assertEqual(find(board, names["#2"])["start"], {"id": "i", "fx": 1, "fy": 0.5})
        self.assertIn("angle has to be a number from 0 to below 360", self.refused([image], [{"set": "i", "props": {"angle": 360}}]))
        self.assertIn('a note has no "angle"', self.refused([note("n")], [{"set": "n", "props": {"angle": 90}}]))

    def test_the_angle_of_a_shape_and_of_a_text(self):
        text = {"id": "t", "type": "text", "x": 0, "y": 0, "text": "Rows", "size": 24, "color": "#1e1e1e", "font": "sans"}
        board, names = changed([box("a"), text], [
            {"set": "a", "props": {"angle": 90}},
            {"set": "t", "props": {"angle": 270}},
            {"add": {"type": "connector", "start": {"id": "a", "fx": 1, "fy": 0.5}, "end": {"id": "t", "fx": 0, "fy": 0.5}}},
        ])
        self.assertEqual(find(board, "a"), {**box("a"), "angle": 90})
        self.assertEqual(find(board, "t"), {**text, "angle": 270})
        line = find(board, names["#2"])
        self.assertAlmostEqual(line["x1"], 50, places=2)
        self.assertAlmostEqual(line["y1"], 80, places=2)
        # The beginning of a text that runs upwards is its lower end.
        x, y, w, h = box_of(find(board, "t"))
        self.assertGreater(h, w)
        self.assertAlmostEqual(line["x2"], x + w / 2, places=2)
        self.assertAlmostEqual(line["y2"], y + h, places=2)

    def test_a_text_that_runs_upwards_grows_upwards(self):
        upright = {"id": "t", "type": "text", "x": 0, "y": 0, "text": "Rows", "size": 24, "color": "#1e1e1e", "font": "sans"}
        text, more = {**upright, "angle": 270}, {"text": "Rows of the table"}
        board, _ = changed([text], [{"set": "t", "props": more}])
        (x, y, _, h), (nx, ny, _, nh) = box_of(text), box_of(find(board, "t"))
        self.assertGreater(nh, h + 50)
        self.assertAlmostEqual(nx, x, places=2)
        self.assertAlmostEqual(ny + nh, y + h, places=2)
        # A place that is given counts, and an upright text has nothing to keep.
        for before, props, place in ((text, {**more, "x": 5}, (5, 0)), (upright, more, (0, 0))):
            board, _ = changed([before], [{"set": "t", "props": props}])
            self.assertEqual((find(board, "t")["x"], find(board, "t")["y"]), place)

    def test_a_weight_and_a_letter_spacing(self):
        title = {"id": "t", "type": "text", "x": 0, "y": 0, "text": "TITLE"}
        after, _ = changed([], [{"add": {**title, "weight": "semibold", "letterSpacing": 0.12}}])
        self.assertEqual((after[0]["weight"], after[0]["letterSpacing"]), ("semibold", 0.12))
        self.assertIn("weight has to be one of", self.refused([], [{"add": {**title, "weight": 600}}]))
        self.assertIn("letterSpacing has to be a number from -0.05 to 0.5", self.refused([], [{"add": {**title, "letterSpacing": 12}}]))
        self.assertIn('a note has no "weight"', self.refused([], [{"add": note("n", weight="medium")}]))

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

    def test_a_polygon_moved_since_gets_its_smooth_corners_back(self):
        drop = {**box("t"), "shape": "polygon", "corners": [[0.5, 0], [1, 1], [0, 1]], "smooth": [1, 2]}
        asked = [{"set": "t", "props": {"shape": "rect", "corners": None, "smooth": None}}]
        self.assertEqual(self.back([drop], asked, [{"set": "t", "props": {"x": 50}}]), ([{**drop, "x": 50}], []))

    def test_a_property_the_agent_added_goes_again(self):
        self.assertEqual(self.back([note("n")], [{"set": "n", "props": {"markdown": True}}]), ([note("n")], []))


class Agent:
    """An agent's changes on a board and taking them back, as room.py does both, with others at work between."""

    def __init__(self, *board: dict[str, Any]):
        self.board = list(board)
        self.own: dict[str, Any] = {}
        self.history: list[Any] = []

    def change(self, *asked: dict[str, Any]) -> dict[str, str]:
        after, names = changed(self.board, list(asked))
        steps = steps_of(self.board, after)
        self.history.append((steps, self.own))
        self.own = left_by_agent(self.own, steps)
        self.board = after
        return names

    def others(self, *patches: dict[str, Any]) -> None:
        self.board = apply_patches(self.board, list(patches))

    def undo(self) -> list[str]:
        steps, earlier = self.history.pop()
        patches, left = taking_back(self.board, steps, self.own)
        self.board = apply_patches(self.board, patches)
        self.own = left_after_undo(self.own, earlier, patches)
        return left

    def ids(self) -> list[str]:
        return [o["id"] for o in self.board]


def lane(name: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "frame", "x": 0, "y": 0, "w": 900, "h": 900, "name": name, **more}


def arrow(name: str, start: str, end: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "connector", "start": {"id": start, "fx": 1, "fy": 0.5}, "end": {"id": end, "fx": 0, "fy": 0.5}, "x1": 100, "y1": 30, "x2": 300, "y2": 30, "color": "#1e1e1e", "width": 2, **more}


class UndoOfWhatOthersTouchedTest(unittest.TestCase):
    def test_what_somebody_else_changed_stays_and_the_rest_goes(self):
        for props, told in (
            ({"text": "Tea"}, "text"), ({"color": "#a5d8ff"}, "color"), ({"x": 50, "y": 0, "w": 200, "h": 200}, "x"), ({"w": 300}, "w"),
            ({"locked": None, "groups": ["g"]}, "groups"), ({"frame": "his"}, "frame"), ({"text": "Tea", "font": "hand"}, "font, text"),
        ):
            with self.subTest(props=props):
                agent = Agent(lane("his"))
                ids = agent.change({"add": note("n", font="sans")}, {"add": box("b")})
                agent.others({"set": ids["n"], "props": props})
                kept = find(agent.board, ids["n"])
                self.assertEqual(agent.undo(), ["%s: kept, as somebody else changed its %s" % (ids["n"], told)])
                self.assertEqual(agent.board, [lane("his"), kept])

    def test_what_was_set_back_or_only_arranged_goes(self):
        agent = Agent()
        n = agent.change({"add": note("n")})["n"]
        agent.others({"set": n, "props": {"text": "Tea"}}, {"set": n, "props": {"text": "Lunch", "order": "a5"}})
        self.assertEqual((agent.undo(), agent.board), ([], []))

    def test_an_arrow_that_only_follows_goes(self):
        # What a browser sends when somebody moves the first box out of the frame.
        agent = Agent()
        ids = agent.change({"add": lane("f")}, {"add": box("a", frame="f")}, {"add": box("b", x=300, frame="f")}, {"add": {"id": "l", "type": "connector", "start": "a", "end": "b", "frame": "f"}})
        line = find(agent.board, ids["l"])
        agent.others(
            {"set": ids["a"], "props": {"x": 0, "y": 950, "w": 100, "h": 60, "frame": None}},
            {"set": ids["l"], "props": {**{k: line[k] for k in ("x1", "x2", "y2", "start", "end")}, "y1": 980, "frame": None}},
        )
        self.assertEqual(agent.undo(), ["%s: kept, as somebody else changed its y, frame" % ids["a"]])
        self.assertEqual(agent.ids(), [ids["a"]])

    def test_an_arrow_whose_end_was_put_elsewhere_stays(self):
        agent = Agent(box("his", x=600))
        ids = agent.change({"add": box("a")}, {"add": box("b", x=300)}, {"add": {"id": "l", "type": "connector", "start": "a", "end": "b"}})
        agent.others({"set": ids["l"], "props": {"end": {"id": "his", "fx": 0, "fy": 0.5}, "x2": 600}})
        self.assertEqual(agent.undo(), ["%s: kept, as somebody else changed its end, x2" % ids["l"]])
        self.assertEqual(agent.ids(), ["his", ids["l"]])

    def test_what_a_connector_of_somebody_else_sticks_to_stays(self):
        agent = Agent(box("his", x=300))
        ids = agent.change({"add": box("a")}, {"add": box("b", y=300)}, {"add": {"type": "connector", "start": "b", "end": "a"}})
        agent.others({"add": arrow("l", ids["a"], "his")})
        self.assertEqual(agent.undo(), ["%s: kept, as somebody else stuck a connector to it" % ids["a"]])
        self.assertEqual(agent.ids(), ["his", ids["a"], "l"])

    def test_a_frame_that_somebody_else_put_something_into_stays(self):
        agent = Agent(note("his"))
        ids = agent.change({"add": lane("out")}, {"add": lane("in", frame="out", w=400)}, {"add": note("n", frame="in")})
        agent.others({"set": "his", "props": {"frame": ids["in"]}})
        self.assertEqual(agent.undo(), ["%s: kept, as somebody else put something into it" % ids["in"]])
        self.assertEqual(agent.ids(), ["his", ids["in"]])

    def test_what_the_agent_put_into_its_frame_does_not_keep_it(self):
        agent = Agent(note("his"))
        agent.change({"add": lane("f")}, {"set": "his", "props": {"frame": "f"}})
        self.assertEqual((agent.undo(), agent.board), ([], [note("his")]))

    def test_what_stays_of_a_frame_goes_to_the_frame_around(self):
        agent = Agent(lane("his"))
        ids = agent.change({"add": lane("f", frame="his", w=400)}, {"add": note("n", frame="f")})
        agent.others({"set": ids["n"], "props": {"text": "Tea"}})
        agent.undo()
        self.assertEqual((agent.ids(), agent.board[1]["frame"]), (["his", ids["n"]], "his"))

    def test_the_agents_own_later_changes_do_not_count(self):
        agent = Agent()
        n = agent.change({"add": note("n")})["n"]
        agent.change({"set": n, "props": {"text": "Dinner", "x": 40}})
        # Left as it was while it was locked, so the agent's text is still there afterwards.
        agent.others({"set": n, "props": {"locked": True}})
        self.assertEqual(agent.undo(), ["%s: locked since" % n])
        agent.others({"set": n, "props": {"locked": None}})
        self.assertEqual((agent.undo(), agent.board), ([], []))

    def test_what_undo_puts_back_is_still_somebody_elses(self):
        for later in ({"set": "n", "props": {"text": "Dinner"}}, {"remove": "n"}, {"set": "n", "props": {"x": 70}}):
            with self.subTest(later=later):
                agent = Agent()
                n = agent.change({"add": note("n")})["n"]
                agent.others({"set": n, "props": {"text": "Tea", "w": 300}})
                agent.change({"remove": n} if "remove" in later else {**later, "set": n})
                self.assertEqual(agent.undo(), [])
                self.assertEqual(agent.undo(), ["%s: kept, as somebody else changed its w, text" % n])
                self.assertEqual(agent.board, [note(n, text="Tea", w=300, font="sans")])


class SkillTest(unittest.TestCase):
    def test_every_example_in_the_skill_is_a_change_the_tool_takes(self):
        examples = re.findall(r"```json\n(.*?)```", (TOOL / "SKILL.md").read_text(encoding="utf-8"), re.S)
        self.assertGreater(len(examples), 3)
        board = [note("3f2a77"), box("91bc02"), {"id": "f00d", "type": "frame", "x": 0, "y": 0, "w": 400, "h": 300, "name": "Lane"}, {"id": "ca5e", "type": "frame", "x": 0, "y": 500, "w": 400, "h": 300, "name": "Below"},
                 box("part", frame="f00d", groups=["popup"])]
        for example in examples:
            with self.subTest(example=example[:60]):
                changed(board, json.loads(example), read_file=lambda file: Picture(file, "image/png", b"", 800, 600))


if __name__ == "__main__":
    unittest.main()
