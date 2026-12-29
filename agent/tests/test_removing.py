"""Removing a group, or a frame with all it holds (room-agent spec, "Remove a group, or a frame with all it holds" and "What others
made is not removed silently")."""

from __future__ import annotations

import unittest
from typing import Any

from tests.test_board import box, note
from tests.test_room import NOTE, RoomCase

from board import Refused, apply_patches, left_by_agent, prepare, steps_of, taking_back


def frame(name: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "frame", "x": 0, "y": 0, "w": 900, "h": 900, "name": name.title(), **more}


BOARD = [
    box("before"), frame("outer"), frame("inner", frame="outer"), note("deep", frame="inner", groups=["popup"]), box("in", frame="outer", groups=["popup", "all"]),
    box("else", x=2000, groups=["popup"]), {"id": "line", "type": "connector", "x1": 100, "y1": 30, "x2": 2000, "y2": 30, "color": "#1e1e1e", "width": 2,
                                            "start": {"id": "in", "fx": 1, "fy": 0.5}, "end": {"id": "else", "fx": 0, "fy": 0.5}},
]


class RemoveTest(unittest.TestCase):
    def left(self, *asked: dict[str, Any], board: list[dict[str, Any]] = BOARD) -> tuple[list[str], list[dict[str, Any]]]:
        """The ids that stay, and what the answer says; one undo has to give the board back."""
        made = prepare(board, list(asked))
        after = apply_patches(board, made.patches)
        steps = steps_of(board, after)
        patches, left = taking_back(after, steps, left_by_agent({}, steps))
        self.assertEqual((apply_patches(after, patches), left), (board, []))
        return [o["id"] for o in after], made.together

    def refused(self, *asked: Any, board: list[dict[str, Any]] = BOARD, **how: Any) -> str:
        with self.assertRaises(Refused) as caught:
            prepare(board, list(asked), **how)
        return str(caught.exception)

    def test_a_frame_with_all_it_holds(self):
        self.assertEqual(self.left({"remove": "outer", "contents": True}), (["before", "else", "line"], [{"remove": "outer", "contents": True, "objects": 4}]))
        self.assertEqual(self.left({"remove": "inner", "contents": True})[0], ["before", "outer", "in", "else", "line"])

    def test_a_group_on_the_board_and_in_one_frame(self):
        self.assertEqual(self.left({"remove_group": "popup"}), (["before", "outer", "inner", "line"], [{"remove_group": "popup", "objects": 3}]))
        self.assertEqual(self.left({"remove_group": "popup", "frame": "outer"})[0], ["before", "outer", "inner", "else", "line"])
        self.assertEqual(self.left({"remove_group": "all"})[0], ["before", "outer", "inner", "deep", "else", "line"])

    def test_a_group_with_a_frame(self):
        board = [{**o, "groups": ["g"]} if o["id"] == "inner" else o for o in BOARD]
        made = prepare(board, [{"remove_group": "g"}])
        after = {o["id"]: o for o in apply_patches(board, made.patches)}
        self.assertNotIn("inner", after)
        self.assertEqual(after["deep"]["frame"], "outer")
        self.assertEqual(self.left({"remove_group": "g"}, board=board)[1][0]["objects"], 1)
        self.assertNotIn("deep", self.left({"remove_group": "g", "contents": True}, board=board)[0])

    def test_a_connector_stays_as_with_a_plain_remove(self):
        plain, group = (apply_patches(BOARD, prepare(BOARD, [patch]).patches) for patch in ({"remove": "in"}, {"remove_group": "all"}))
        self.assertEqual(plain, group)

    def test_removed_and_drawn_again_in_one_list(self):
        made = prepare(BOARD, [{"remove_group": "popup"}, {"add": box("new", groups=["popup"])}])
        self.assertEqual([o["id"] for o in apply_patches(BOARD, made.patches)], ["before", "outer", "inner", "line", made.names["new"]])
        # What the list itself added never was on the board.
        self.assertEqual(prepare([box("a")], [{"add": box("new", groups=["g"])}, {"remove_group": "g"}]).patches, [])

    def test_locked_ones_are_named_and_all_stays(self):
        board = [{**o, "locked": True} if o["id"] == "deep" else o for o in BOARD]
        said = self.refused({"remove": "outer", "contents": True}, board=board)
        self.assertIn('locked, or grouped with an object that is:\n     the note deep ("Lunch")', said)
        self.assertNotIn("the frame inner", said)
        self.assertIn("locked", self.refused({"remove_group": "all"}, board=board))
        self.left({"set": "deep", "props": {"locked": None}}, {"remove": "outer", "contents": True}, board=board)

    def test_what_fits_nothing_or_makes_no_sense(self):
        for patch, said in (
            ({"remove_group": "nope"}, "no object on the board is in a group named 'nope'"),
            ({"remove_group": "popup", "frame": "before"}, "limits remove_group to a frame, and 'before' is a shape"),
            ({"remove_group": "nope", "frame": "outer"}, "no object in the frame 'outer'"),
            ({"remove_group": "popup", "contents": True}, "has no frame in it"),
            ({"remove_group": ["popup"]}, "by its name, as text"),
            ({"remove": "before", "contents": True}, "'before' is a shape"),
            ({"remove": "nope", "contents": True}, "no object has an id that starts with 'nope'"),
            ({"remove": "outer", "contents": "yes"}, '"contents" has to be true or false'),
            ({"remove": "outer", "others": True}, '"others" stands beside'),
            ({"remove": "outer", "frame": "inner"}, "a patch is"),
        ):
            with self.subTest(patch=patch):
                self.assertIn(said, self.refused({"remove": "line"}, patch))

    def test_those_of_others_are_named(self):
        def whose(obj: dict[str, Any]) -> str | None:
            return "Stefan added it" if obj["id"] == "deep" else None

        said = self.refused({"remove": "outer", "contents": True}, whose=whose)
        self.assertIn('has 1 of 4 objects that are not only yours:\n     the note deep ("Lunch"): Stefan added it', said)
        self.assertIn('"others": true', said)
        made = prepare(BOARD, [{"remove": "outer", "contents": True, "others": True}], whose=whose)
        self.assertEqual(made.together, [{"remove": "outer", "contents": True, "objects": 4, "of_others": [{"id": "deep", "type": "note", "text": "Lunch", "why": "Stefan added it"}]}])

    def test_a_long_refusal_counts_the_rest(self):
        board = [box("b%d" % i, groups=["g"]) for i in range(30)]
        said = self.refused({"remove_group": "g"}, board=board, whose=lambda obj: "Stefan added it")
        self.assertEqual((said.count("Stefan added it"), "and 10 more" in said), (20, True))


class RoomRemoveTest(RoomCase):
    """The patches in a real room, where the tool knows who did what."""

    def setUp(self):
        super().setUp()
        self.join()
        self.ok("read")
        popup = {"type": "note", "text": "Popup", "frame": "lane", "groups": ["popup"]}
        self.ids = self.ok("change", "-", stdin=[
            {"add": {"id": "lane", "type": "frame", "name": "Lane", "x": 1000, "y": 0, "w": 900, "h": 500}},
            {"add": {**popup, "id": "a", "x": 1010, "y": 10}}, {"add": {**popup, "id": "b", "x": 1300, "y": 10}},
        ])["added"]
        self.drawn = self.room.objects

    def test_the_agents_own_go_at_once_and_come_back(self):
        seq = self.room.seq
        patch = {"remove": "lane", "contents": True}
        self.assertEqual(self.ok("change", "-", "--try", stdin=[patch])["removed_together"], [{**patch, "objects": 3}])
        self.assertEqual(self.room.seq, seq)
        self.assertEqual(self.ok("change", "-", stdin=[patch]), {"added": {}, "changed": [], "removed": [], "removed_together": [{**patch, "objects": 3}], "warnings": []})
        self.assertEqual((self.room.seq, len(self.room.objects)), (seq + 1, 2))
        self.ok("undo")
        self.assertEqual(self.room.objects, self.drawn)

    def test_stefans_note_in_the_frame(self):
        self.stefan({"add": {**NOTE, "id": "his", "text": "Mine", "frame": self.ids["lane"]}})
        patch = {"remove": "lane", "contents": True}
        for _ in range(2):
            self.assertIn('the note his ("Mine"): Stefan added it', self.refused("change", "-", stdin=[patch]))
            self.ok("read")  # what the agent has read is still Stefan's
        self.assertIn("Stefan added it", self.refused("change", "-", "--try", stdin=[patch]))
        gone = self.ok("change", "-", stdin=[{**patch, "others": True}])["removed_together"]
        self.assertEqual(gone, [{**patch, "objects": 4, "of_others": [{"id": "his", "type": "note", "text": "Mine", "why": "Stefan added it"}]}])

    def test_the_agents_note_that_stefan_changed(self):
        patch = {"remove_group": "popup"}
        self.stefan({"set": self.ids["a"], "props": {"order": "a5"}})  # the drawing order alone does not count
        self.assertEqual(self.ok("change", "-", "--try", stdin=[patch])["removed_together"][0]["objects"], 2)
        self.stefan({"set": self.ids["a"], "props": {"text": "Stefan's words"}})
        self.assertIn("Stefan changed its text", self.refused("change", "-", stdin=[patch]))
        self.ok("read", "--changes")
        self.assertNotIn("of_others", self.ok("change", "-", stdin=[patch])["removed_together"][0])

    def test_on_the_board_before_the_agent_came(self):
        self.stefan({"set": "note-1", "props": {"groups": ["popup"]}})
        said = self.refused("change", "-", stdin=[{"remove_group": "popup"}])
        self.assertIn('the note note-1 ("Lunch"): you did not add it, and Stefan changed it since you read it', said)
        self.assertIn("Yours is what you added since you joined", said)
        self.assertEqual(self.ok("change", "-", stdin=[{"remove_group": "popup", "frame": "lane"}])["removed_together"][0]["objects"], 2)


if __name__ == "__main__":
    unittest.main()
