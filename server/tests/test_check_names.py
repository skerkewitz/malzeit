"""dev/check_names.py: names that the glossary has replaced."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "dev"))

import check_names

NAMES = [("Keep the tool", "tool selection lock"), ("dots around the", "connect dot"), ("line with the keys", "hint bar")]


class Names(unittest.TestCase):
    def test_the_table_is_read(self):
        table = '# G\n\n## Names that are gone\n\nSee "this".\n\n| Old | Why | Name |\n|---|---|---|\n| "Keep the tool", "the row" | "x" | lock |\n\n## More\n\n| "no" | | |\n'
        self.assertEqual(check_names.gone(table), [("Keep the tool", "lock"), ("the row", "lock")])

    def test_an_old_name_is_found_with_its_line(self):
        self.assertEqual(check_names.uses("a\nWhile Keep the tool is on", NAMES), [(2, "Keep the tool", "tool selection lock")])

    def test_over_a_line_break_in_a_text_and_in_comments(self):
        for text in ("the line with\nthe keys", "  // the line with\n  // the keys", " * the line with\n   * the keys", "# the line with\n# the keys"):
            with self.subTest(text):
                self.assertEqual([old for _, old, _ in check_names.uses(text, NAMES)], ["line with the keys"])

    def test_case_and_whole_words_count(self):
        self.assertEqual(check_names.uses("keep the tool active, Keep the tools", NAMES), [])

    def test_an_official_name_may_hold_an_old_one(self):
        self.assertEqual(check_names.uses("the connect\ndots around the shape. Connect dots around the note", NAMES), [])

    def test_the_user_guide_is_looked_at_and_not_its_packages(self):
        self.assertIn("guide/pages", check_names.WHERE)
        self.assertNotIn("guide", check_names.WHERE)

    def test_malzeit_uses_none(self):
        count, problems = check_names.check(check_names.ROOT)
        self.assertGreater(count, 0)
        self.assertEqual(problems, [])


if __name__ == "__main__":
    unittest.main()
