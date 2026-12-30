"""What others changed since the agent last read the board, without a room (room-agent spec, "Read what others changed")."""

from __future__ import annotations

import unittest
from typing import Any

import about
from board import apply_patches, holders, frame_around, relative_to, shown
from objects import encode_points
from since import Others, Since, told


def note(name: str, **more: Any) -> dict[str, Any]:
    return {"id": name, "type": "note", "x": 0, "y": 0, "w": 200, "h": 200, "text": "Lunch", "color": "#ffec99", **more}


def put(object_id: str, **props: Any) -> dict[str, Any]:
    return {"set": object_id, "props": props}


class Board:
    """A board that the agent has read, and that people change."""

    def __init__(self, *objects: dict[str, Any]):
        self.objects = list(objects)
        self.since = Since(self.objects)

    def change(self, who: str | None, *patches: dict[str, Any]) -> None:
        """A change by `who`, "me" for the agent and None for nobody knows whom."""
        before, self.objects = self.objects, apply_patches(self.objects, list(patches))
        if who == "me":
            self.since.mine(before, self.objects)
        else:
            self.since.theirs(before, self.objects, who)

    def of(self, object_id: str) -> Others | None:
        return self.since.of(object_id, {o["id"]: o for o in self.objects})

    def told(self, relative: bool = False, full: bool = False) -> dict[str, Any]:
        def describe(board: list[dict[str, Any]], objects: list[dict[str, Any]]) -> list[dict[str, Any]]:
            held, held_by = {o["id"]: o for o in board}, holders(board)
            out = [shown(o, held, full) for o in objects]
            return [relative_to(o, frame_around(o, held, held_by)) for o in out] if relative else out

        return told(self.since, self.objects, describe, relative)

    def props(self, **how: bool) -> list[tuple[str, str | None, dict[str, Any]]]:
        return [(c["id"], c["by"], c["props"]) for c in self.told(**how)["changed"]]


class SinceTest(unittest.TestCase):
    def test_each_person_with_what_they_set(self):
        board = Board(note("a", markdown=True))
        board.change("Stefan", put("a", x=40, markdown=None))
        board.change("Anna", put("a", text="Dinner"))
        self.assertEqual(board.told(), {"added": [], "removed": [], "changed": [
            {"id": "a", "type": "note", "text": "Dinner", "by": "Stefan", "props": {"x": 40, "markdown": None}},
            {"id": "a", "type": "note", "text": "Dinner", "by": "Anna", "props": {"text": "Dinner"}},
        ]})
        self.assertEqual(board.of("a"), Others("changed", {"Stefan": ["x", "markdown"], "Anna": ["text"]}))

    def test_added_and_removed(self):
        board = Board(note("a"), note("b", text="Old " * 40))
        board.change("Stefan", {"add": note("c", text="New")}, {"remove": "b"})
        board.change("Anna", put("c", x=5))
        answer = board.told()
        self.assertEqual(answer["added"], [{**note("c", text="New", x=5), "by": "Stefan"}])
        self.assertEqual(answer["changed"], [])
        self.assertEqual([(o["id"], o["type"], o["by"], len(o["text"])) for o in answer["removed"]], [("b", "note", "Stefan", 80)])
        self.assertEqual((board.of("a"), board.of("b"), board.of("c")), (None, Others("removed", {"Stefan": []}), Others("added", {"Stefan": []})))

    def test_what_came_and_went_is_not_told(self):
        board = Board(note("a"))
        board.change("Stefan", {"add": note("b")}, put("a", x=9))
        board.change("Anna", {"remove": "b"}, put("a", x=0))
        self.assertEqual(board.told(), {"added": [], "changed": [], "removed": []})
        self.assertEqual(board.since.all({o["id"]: o for o in board.objects}), {})

    def test_removed_and_brought_back(self):
        board = Board(note("a"))
        board.change("Anna", put("a", text="Dinner"))
        board.change("Stefan", {"remove": "a"})
        board.change("Stefan", {"add": note("a", text="Dinner")})
        self.assertEqual(board.props(), [("a", "Anna", {"text": "Dinner"})])

    def test_the_agents_own_changes_are_left_out(self):
        board = Board(note("a"), note("gone"))
        board.change("me", {"add": note("mine")}, put("a", x=100), {"remove": "gone"})
        self.assertEqual(board.told(), {"added": [], "changed": [], "removed": []})
        board.change("Stefan", put("a", color="#a5d8ff"), put("mine", y=7))
        self.assertEqual(board.props(), [("a", "Stefan", {"color": "#a5d8ff"}), ("mine", "Stefan", {"y": 7})])
        board.change("Stefan", {"remove": "mine"})
        self.assertEqual([o["id"] for o in board.told()["removed"]], ["mine"])

    def test_the_agent_changed_over_it(self):
        board = Board(note("a"))
        board.change("Stefan", put("a", text="Dinner", x=5))
        board.change("me", put("a", text="Tea", x=5))
        self.assertEqual(board.props(), [("a", "Stefan", {"x": 5})])
        # Its undo puts Stefan's words back, which the agent has not read.
        board.change("me", put("a", text="Dinner"))
        self.assertEqual(board.props(), [("a", "Stefan", {"x": 5, "text": "Dinner"})])

    def test_the_agent_removed_it_and_took_that_back(self):
        board = Board(note("a"))
        board.change("Stefan", put("a", text="Dinner"), {"add": note("b")})
        board.change("me", {"remove": "a"}, {"remove": "b"})
        self.assertEqual(board.told(), {"added": [], "changed": [], "removed": []})
        board.change("me", {"add": note("a", text="Dinner")}, {"add": note("b")})
        self.assertEqual(board.props(), [("a", "Stefan", {"text": "Dinner"})])
        self.assertEqual([o["by"] for o in board.told()["added"]], ["Stefan"])

    def test_nobody_knows_who(self):
        board = Board(note("a"), note("b"), note("c"))
        board.change("Stefan", put("a", x=5))
        self.assertNotIn("not_known_who", board.told())
        board.change(None, put("a", y=6), {"remove": "b"}, {"add": note("d")})
        answer = board.told()
        self.assertEqual(board.props(), [("a", "Stefan", {"x": 5}), ("a", None, {"y": 6})])
        self.assertEqual([answer[k][0]["by"] for k in ("added", "removed")], [None, None])
        self.assertIn("who did it is not known", answer["not_known_who"])

    def test_the_description_and_the_tags(self):
        board = Board({**about.EMPTY, "description": "Login", "tag:api": "API"})
        board.change("Stefan", put("about", **{"description": "How login works", "tag:api": None}))
        board.change("Anna", put("about", **{"tag:retro": "Retro"}))
        answer = board.told()
        self.assertEqual(answer["about"], [{"by": "Stefan", "description": "How login works", "remove_tags": ["API"]}, {"by": "Anna", "add_tags": ["Retro"]}])
        self.assertEqual((answer["added"], answer["changed"]), ([], []))
        empty = Board()
        empty.change("Stefan", {"add": {**about.EMPTY, "description": "New"}})
        self.assertEqual(empty.told()["about"], [{"by": "Stefan", "description": "New"}])

    def test_the_grid_and_the_palette_are_no_objects(self):
        board = Board({"id": "grid", "type": "grid", "on": True, "step": 40})
        board.change("Stefan", put("grid", step=80), {"add": {"id": "palette", "type": "palette", "#e03131": False}})
        self.assertEqual(board.since.all({o["id"]: o for o in board.objects}), {})

    def test_handwriting_as_read_prints_it(self):
        ink = {"id": "ink", "type": "stroke", "points": encode_points([10, 40, 30, 20]), "color": "#1e1e1e", "width": 3}
        board = Board(ink)
        board.change("Stefan", put("ink", points=encode_points([15, 40, 35, 20])))
        self.assertEqual(board.props(), [("ink", "Stefan", {"x": 15})])
        self.assertEqual(board.props(full=True), [("ink", "Stefan", {"points": [15, 40, 35, 20]})])

    def test_an_arrow_that_only_follows_is_not_told(self):
        line = {"id": "l", "type": "connector", "x1": 200, "y1": 100, "x2": 400, "y2": 0, "color": "#1e1e1e", "width": 2, "start": {"id": "a", "fx": 1, "fy": 0.5}}
        board = Board(note("a"), note("b", x=900), line)
        board.change("Stefan", put("a", x=50), put("l", x1=250))
        self.assertEqual([i for i, *_ in board.props()], ["a"])
        board.change("Anna", put("l", start={"id": "b", "fx": 0, "fy": 0.5}, x1=900))
        self.assertEqual(board.props()[1:], [("l", "Anna", {"x1": 900, "start": {"id": "b", "fx": 0, "fy": 0.5}})])


class RelativeTest(unittest.TestCase):
    def setUp(self):
        self.board = Board({"id": "f", "type": "frame", "x": 100, "y": 100, "w": 500, "h": 400, "name": "Lane"}, note("in", x=110, y=120, frame="f"), note("out", x=900))

    def test_what_a_moved_frame_took_along_is_left_out(self):
        self.board.change("Stefan", put("f", x=300), put("in", x=310))
        self.assertEqual(self.board.props(), [("f", "Stefan", {"x": 300}), ("in", "Stefan", {"x": 310})])
        self.assertEqual(self.board.props(relative=True), [("f", "Stefan", {"x": 300})])

    def test_a_place_in_the_frame(self):
        self.board.change("Anna", put("in", x=130))
        self.assertEqual(self.board.told(relative=True)["changed"], [{"id": "in", "type": "note", "text": "Lunch", "by": "Anna", "relative": True, "props": {"x": 30}}])
        self.board.change("Anna", put("in", x=110, color="#a5d8ff"))
        self.assertEqual(self.board.told(relative=True)["changed"][0].get("relative"), None)

    def test_a_frame_with_ten_notes(self):
        notes = [note("n%d" % i, x=110 + i, frame="f") for i in range(10)]
        self.board.change("me", *[{"add": n} for n in notes])
        self.board.change("Stefan", put("f", y=0), put("in", y=20), *[put(n["id"], y=-100) for n in notes])
        self.assertEqual(self.board.props(relative=True), [("f", "Stefan", {"y": 0})])

    def test_only_the_corner_of_the_frame_moved(self):
        self.board.change("Stefan", put("f", x=50, w=550))
        self.assertEqual(self.board.props(relative=True), [("f", "Stefan", {"x": 50, "w": 550}), ("in", "Stefan", {"x": 60})])

    def test_into_the_frame_and_the_frame_removed(self):
        self.board.change("Anna", put("out", frame="f"))
        self.assertEqual(self.board.props(relative=True), [("out", "Anna", {"x": 800, "y": -100, "frame": "f"})])
        self.board.change("Stefan", {"remove": "f"})
        self.assertIn(("in", "Stefan", {"x": 110, "y": 120}), self.board.props(relative=True))


if __name__ == "__main__":
    unittest.main()
