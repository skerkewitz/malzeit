"""Tests for dev/check_citations.py, which finds comments that cite a requirement no spec has."""

from __future__ import annotations

import importlib.util
import os
import tempfile
import unittest
from pathlib import Path

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load():
    spec = importlib.util.spec_from_file_location("check_citations", os.path.join(ROOT, "dev", "check_citations.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CheckCitationsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.check = load()

    def test_reads_every_form_of_a_citation(self):
        cases = {
            '// The grid (layout spec, "The grid").': [("layout", "The grid")],
            '/* Shared-board spec, "A change". */': [("shared-board", "A change")],
            '// Grids (frames spec, quick-bar spec\n  // "Grids popover").': [("quick-bar", "Grids popover")],
            '// (notes spec, "A link" and "A box")': [("notes", "A link"), ("notes", "A box")],
            '// (notes spec, "A link"; "A box")': [("notes", "A link"), ("notes", "A box")],
            '// (rooms spec, "People"; presence spec, "Follow")': [("rooms", "People"), ("presence", "Follow")],
            '// (notes, shape-text and frames specs, "Size")': [("notes", "Size"), ("shape-text", "Size"), ("frames", "Size")],
            '// (images spec, design of add-images), "quoted"': [],
        }
        for text, expected in cases.items():
            with self.subTest(text=text):
                self.assertEqual([(c, n) for _, c, n in self.check.citations(text)], expected)

    def test_reads_a_citation_over_lines_and_says_where_it_starts(self):
        text = 'let a;\n\n  /** Sizes (drawing-style\n   * spec, "Line\n   * widths"). */\n# (server spec,\n# "Rooms")\n'
        self.assertEqual(self.check.citations(text), [(3, "drawing-style", "Line widths"), (6, "server", "Rooms")])

    def test_names_what_is_wrong(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, text in {
                "openspec/specs/layout/spec.md": "### Requirement: The grid\n#### Scenario: Off\n",
                "openspec/specs/frames/spec.md": "### Requirement: Names\n",
                "web/src/a.ts": '// (layout spec, "The grid"), (layout spec, "Off")\n// (layout spec, "Names")\n',
                "server/malzeit_server/b.py": '# (grids spec, "The grid")\n',
            }.items():
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text, encoding="utf-8")
            count, problems = self.check.check(root)
        self.assertEqual(count, 4)
        self.assertEqual(problems, [
            'web/src/a.ts:2 cites the layout spec, "Names": the spec has no such requirement or scenario; it is in frames',
            'server/malzeit_server/b.py:1 cites the grids spec, "The grid": there is no such spec',
        ])


if __name__ == "__main__":
    unittest.main()
