"""The description and the tags of a board (room-agent spec, "The description and the tags from the tool")."""

from __future__ import annotations

import json
import unittest
from typing import Any

from tests import ROOT

import about
from board import Refused, apply_patches, left_by_agent, prepare, steps_of, taking_back

CASES = json.loads((ROOT / "testdata" / "objects" / "about.json").read_text(encoding="utf-8"))


def entry(**more: Any) -> dict[str, Any]:
    return {**about.EMPTY, **more}


def asked(board: list[dict[str, Any]], *changes: Any) -> list[dict[str, Any]]:
    """The board after the agent's list."""
    return apply_patches(board, prepare(board, [{"about": change} for change in changes]).patches)


class AboutTest(unittest.TestCase):
    def test_takes_what_malzeit_takes(self):
        for case in CASES:
            with self.subTest(case=case["name"]):
                self.assertEqual(about.is_taken(case["entry"]), case["taken"])

    def test_reads_an_empty_board_and_one_with_both(self):
        self.assertEqual(about.shown([]), {"description": "", "tags": []})
        self.assertEqual(about.shown([entry(description="Login", **{"tag:b": "B", "tag:a": "a"})]), {"description": "Login", "tags": ["a", "B"]})

    def test_the_agent_describes_the_board(self):
        board = asked([], {"description": " How login works ", "add_tags": ["API", " login"]})
        self.assertEqual(board, [entry(description="How login works", **{"tag:api": "API", "tag:login": "login"})])
        self.assertEqual(asked(board, {"description": None, "remove_tags": ["Api"]}), [entry(**{"tag:login": "login"})])

    def test_the_first_spelling_of_a_tag_stays(self):
        board = [entry(**{"tag:api": "API"})]
        self.assertEqual(prepare(board, [{"about": {"add_tags": ["api"]}}]).patches, [])
        self.assertEqual(about.shown(asked([], {"add_tags": ["Api", "API"]}, {"add_tags": ["api"]}))["tags"], ["Api"])
        self.assertEqual(about.shown(asked(board, {"remove_tags": ["API"], "add_tags": ["api"]}))["tags"], ["api"])

    def test_only_what_changes_is_sent(self):
        board = [entry(description="Login", **{"tag:api": "API"})]
        self.assertEqual(prepare(board, [{"about": {"description": "Login", "add_tags": ["new"]}}]).patches, [{"set": "about", "props": {"tag:new": "new"}}])

    def test_what_a_board_does_not_take_is_refused(self):
        full = [entry(**{"tag:%d" % i: str(i) for i in range(20)})]
        for board, change, told in (
            ([], {"description": "x" * 501}, "at most 500"),
            ([], {"add_tags": ["y" * 31]}, "1 to 30"),
            ([], {"add_tags": ["  "]}, "1 to 30"),
            ([], {"add_tags": "API"}, "list of tags"),
            ([], {"tags": ["API"]}, "add_tags and remove_tags"),
            ([], {}, "at least one"),
            (full, {"add_tags": ["one more"]}, "at most 20 tags"),
        ):
            with self.subTest(change=change), self.assertRaises(Refused) as caught:
                prepare(board, [{"about": change}])
            self.assertIn(told, str(caught.exception))
        self.assertEqual(len(about.shown(asked(full, {"add_tags": ["one more"], "remove_tags": ["3"]}))["tags"]), 20)

    def test_undo_leaves_what_somebody_else_added(self):
        board = asked([], {"description": "Login", "add_tags": ["API"]})
        steps = steps_of([], board)
        theirs = apply_patches(board, [{"set": "about", "props": {"tag:retro": "Retro"}}])
        patches, left = taking_back(theirs, steps, left_by_agent({}, steps))
        self.assertEqual((apply_patches(theirs, patches), left), ([entry(**{"tag:retro": "Retro"})], []))


if __name__ == "__main__":
    unittest.main()
