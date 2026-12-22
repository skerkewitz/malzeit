"""Tests for dev/lucide_icon.py, which turns a Lucide SVG into a line of web/src/ui/icons.ts
(ADR-6HVT2XQS)."""

from __future__ import annotations

import importlib.util
import os
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load():
    spec = importlib.util.spec_from_file_location("lucide_icon", os.path.join(ROOT, "dev", "lucide_icon.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def svg(body: str) -> str:
    return (
        "<!-- @license lucide-static v1.94.0 - ISC -->\n"
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" '
        'fill="none" stroke="currentColor" stroke-width="2">' + body + "</svg>"
    )


class LucideIconTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.icon = load()

    def test_paths_are_joined_and_a_leading_relative_move_made_absolute(self):
        d = self.icon.path_data(svg('<path d="M12 4v16" /><path d="m5 8 4 4-1 1" /><path d="m2 2h3" />'))
        self.assertEqual(d, "M12 4v16M5 8l4 4-1 1M2 2h3")

    def test_lines_and_points(self):
        d = self.icon.path_data(svg('<line x1="22" x2="2" y1="6" y2="6" /><polyline points="1 2 3 4" /><polygon points="1,2 3,4 5,6" />'))
        self.assertEqual(d, "M22 6L2 6M1 2 3 4M1 2 3 4 5 6z")

    def test_rounded_rect(self):
        d = self.icon.path_data(svg('<rect width="9" height="6" x="6" y="14" rx="2" />'))
        self.assertEqual(d, "M8 14h5a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z")

    def test_square_rect(self):
        self.assertEqual(self.icon.path_data(svg('<rect width="4" height="5" x="1" y="2" />')), "M1 2h4v5h-4z")

    def test_circle_and_ellipse(self):
        d = self.icon.path_data(svg('<circle cx="12" cy="5" r="1" /><ellipse cx="12" cy="5" rx="9" ry="3" />'))
        self.assertEqual(d, "M11 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0")

    def test_refuses_what_icons_ts_cannot_draw(self):
        with self.assertRaises(ValueError):
            self.icon.path_data(svg('<circle cx="12" cy="12" r="3" fill="currentColor" />'))
        with self.assertRaises(ValueError):
            self.icon.path_data(svg('<text x="1" y="1">A</text>'))

    def test_entry_takes_the_name_from_the_file_or_the_argument(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "chevron-down.svg")
            with open(path, "w", encoding="utf-8") as f:
                f.write(svg('<path d="m6 9 6 6 6-6" />'))
            self.assertEqual(self.icon.entry(path), '  chevronDown: "M6 9l6 6 6-6", // chevron-down')
            self.assertEqual(self.icon.entry("down=" + path), '  down: "M6 9l6 6 6-6", // chevron-down')


if __name__ == "__main__":
    unittest.main()
