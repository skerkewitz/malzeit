"""How large the tool takes texts to be, and where those of connectors lie: the cases of testdata/texts/, which the
app's tests run too (room-agent spec, "How large a text is")."""

from __future__ import annotations

import json
import math
import unittest

from tests import ROOT

from board import place_ends
from drawn import labels_of, text_in, way_of
from measure import Face, text_size, width

CASES = json.loads((ROOT / "testdata" / "texts" / "cases.json").read_text(encoding="utf-8"))
NEAR = 3.0
"""How far the way of a connector and its texts may be off: the tool draws heads and round corners simpler."""


def far_from(point, way):
    """How far `point` is from the line through `way`."""
    best = math.inf
    for (ax, ay), (bx, by) in zip(way, way[1:]):
        dx, dy = bx - ax, by - ay
        t = min(1, max(0, ((point[0] - ax) * dx + (point[1] - ay) * dy) / ((dx * dx + dy * dy) or 1)))
        best = min(best, math.dist(point, (ax + t * dx, ay + t * dy)))
    return best


class Lettering(unittest.TestCase):
    """The weight and the letter spacing of a text (room-agent spec, "Weights and letter spacing from the tool")."""

    def size(self, **more):
        return text_size({"type": "text", "text": "TITLE", "size": 20, "font": "sans", **more})

    def test_the_room_lies_between_letters(self):
        self.assertAlmostEqual(self.size(letterSpacing=0.5)[0], self.size()[0] + 4 * 10)
        self.assertAlmostEqual(self.size(letterSpacing=-0.05)[0], self.size()[0] - 4)

    def test_code_and_joined_scripts_have_none(self):
        for words, more in (("مرحبا", {}), ("`TITLE`", {"markdown": True})):
            self.assertEqual(self.size(text=words, letterSpacing=0.5, **more), self.size(text=words, **more))

    def test_a_weight_is_between_regular_and_bold(self):
        bold = self.size(text="**TITLE**", markdown=True)[0]
        widths = [self.size()[0], self.size(weight="medium")[0], self.size(weight="semibold")[0], bold]
        self.assertEqual(widths, sorted(set(widths)))
        self.assertEqual(self.size(text="**TITLE**", markdown=True, weight="semibold")[0], bold)


class Cases(unittest.TestCase):
    maxDiff = None

    def objects(self, kind):
        for case in CASES:
            held = {o["id"]: o for o in case["objects"]}
            for obj in case["objects"]:
                if obj["type"] in kind and obj["id"] in case["expected"]:
                    yield "%s: %s" % (case["name"], obj["id"]), obj, held, case["expected"][obj["id"]]

    def test_texts(self):
        for name, obj, _, expected in self.objects(("text",)):
            for got, wanted in zip(text_size(obj), (expected["w"], expected["h"])):
                self.assertAlmostEqual(got, wanted, delta=0.05, msg=name)

    def test_shapes_and_notes(self):
        for name, obj, _, expected in self.objects(("shape", "note")):
            laid = text_in(obj).laid
            self.assertAlmostEqual(laid.size, expected["size"], delta=0.05, msg=name)
            self.assertAlmostEqual(laid.h, expected["h"], delta=0.2, msg=name)
            if "starts" in expected:
                # The cells of a table are lines of their own here, and one line for each row in the app.
                rows = {}
                for x, y, _, _ in text_in(obj).lines():
                    rows.setdefault(round(y, 3), []).append(x - obj["x"])
                starts = [min(xs) for xs in rows.values()]
                self.assertEqual(len(starts), len(expected["starts"]), name)
                for got, wanted in zip(starts, expected["starts"]):
                    self.assertAlmostEqual(got, wanted, delta=0.2, msg=name)

    def test_connectors(self):
        for name, obj, held, expected in self.objects(("connector",)):
            with self.subTest(name):
                line = place_ends(obj, held)
                way = way_of(line, held)
                wanted = list(zip(expected["way"][::2], expected["way"][1::2]))
                self.assertLess(max([far_from(p, wanted) for p in way.points] + [far_from(p, way.points) for p in wanted]), NEAR)
                labels = {key: (text.x, text.top, text.laid.w, text.laid.h) for key, text in labels_of(line, way).items()}
                self.assertEqual(set(labels), set(expected["labels"]))
                for key, box in expected["labels"].items():
                    self.assertLess(max(abs(a - b) for a, b in zip(labels[key], box)), NEAR, (key, labels[key], box))


class Widths(unittest.TestCase):
    def test_what_the_table_leaves_out(self):
        self.assertEqual(width("é", Face("sans")), width("e", Face("sans")))
        self.assertEqual(width("e\u0301", Face("hand")), width("e", Face("hand")))
        self.assertEqual(width("abc", Face("mono", bold=True)), 3 * 0.6)
        # No font of malzeit has these; the system's draws them.
        self.assertEqual(width("漢字", Face("serif")), 2.0)


if __name__ == "__main__":
    unittest.main()
