"""The tool's rules for objects: the cases in testdata/objects/, which web/tests/object-cases.test.ts
runs against the app as well, and the boards the app itself has saved."""

from __future__ import annotations

import json
import unittest
from typing import Any

from tests import ROOT

from board import NOT_OBJECTS
from objects import COLOURS, TYPES, box_of, decode_points, encode_points, mistakes, properties, with_colours, with_defaults

CASES = ROOT / "testdata" / "objects"
FIXTURES = ROOT / "web" / "tests" / "fixtures"


def cases(name: str) -> list[dict[str, Any]]:
    return json.loads((CASES / name).read_text(encoding="utf-8"))


def coloured(obj: dict[str, Any], key: str, name: str) -> dict[str, Any]:
    """`obj` with the colour `name` in its property `key`, as the tool completes it."""
    value = [{**grid, "color": name} for grid in obj[key]] if key == "grids" else name
    return with_colours({**obj, key: value}, obj["type"])


def newest_boards() -> list[dict[str, Any]]:
    """The saved boards of the newest format among the fixtures."""
    boards = [json.loads(path.read_text(encoding="utf-8")) for path in FIXTURES.glob("*.malzeit")]
    newest = max(board["malzeit"] for board in boards)
    return [board for board in boards if board["malzeit"] == newest]


class RulesTest(unittest.TestCase):
    def test_takes_what_malzeit_draws(self):
        for case in cases("drawable.json"):
            with self.subTest(case=case["name"]):
                self.assertEqual(mistakes(case["object"]), {})

    def test_refuses_what_malzeit_does_not_draw(self):
        for case in cases("undrawable.json"):
            with self.subTest(case=case["name"]):
                self.assertEqual(len(mistakes(case["object"])), 1)

    def test_refuses_properties_malzeit_does_not_know(self):
        for case in cases("unknown.json"):
            with self.subTest(case=case["name"]):
                self.assertEqual(sorted(mistakes(case["object"])), sorted(case["unknown"]))

    def test_every_property_is_in_a_drawable_case(self):
        # The app's test keeps each of them, so objects.json lists none the app does not know.
        shown: dict[str, set[str]] = {kind: set() for kind in TYPES}
        for case in cases("drawable.json"):
            shown[case["object"]["type"]] |= set(case["object"])
        for kind in TYPES:
            every = {"locked", "order", "frame", "groups", "opacity", "groupOpacity"} if kind != "shape" else set()
            self.assertEqual(set(properties(kind)) - every - shown[kind], set(), kind)

    def test_takes_every_object_of_the_newest_saved_boards(self):
        # A change of the format adds a board that uses it, so a new property fails here.
        for board in newest_boards():
            for obj in board["objects"]:
                if obj["type"] not in NOT_OBJECTS:
                    with self.subTest(type=obj["type"], id=obj["id"]):
                        self.assertEqual(mistakes(obj), {})

    def test_a_mistake_says_what_is_allowed(self):
        found = mistakes({"id": "o", "type": "note", "x": 0, "y": 0, "w": 1, "h": 1, "text": "", "color": "teal", "colour": 1})
        self.assertIn("yellow, orange, pink", found["color"])
        self.assertIn('no "colour"', found["colour"])


class HelpersTest(unittest.TestCase):
    def test_a_colour_goes_by_its_name(self):
        line, light = COLOURS["line"], COLOURS["note"]
        self.assertEqual(with_colours({"color": "blue"}, "note")["color"], light["blue"])
        self.assertEqual(with_colours({"color": "blue", "textColor": "blue", "fill": "blue"}, "shape"), {"color": line["blue"], "textColor": line["blue"], "fill": light["blue"]})
        self.assertEqual(with_colours({"x": 1, "text": "red"}, "shape"), {"x": 1, "text": "red"})
        self.assertEqual(with_colours({"color": "red"}, None), {"color": "red"})

    def test_the_colour_of_a_shadow_is_a_strong_one(self):
        own = {"x": 0, "y": 4, "blur": 6, "color": "blue"}
        self.assertEqual(with_colours({"shadow": own}, "shape"), {"shadow": {**own, "color": COLOURS["line"]["blue"]}})
        self.assertEqual(own["color"], "blue")
        self.assertEqual(with_colours({"shadow": "raised"}, "image"), {"shadow": "raised"})

    def test_the_second_colour_of_a_gradient_goes_by_its_name_as_a_fill_does(self):
        gradient = {"kind": "linear", "from": [0.5, 0], "to": [0.5, 1], "stops": [[1, "blue"]]}
        named = with_colours({"gradient": gradient}, "shape")["gradient"]
        self.assertEqual(named, {**gradient, "stops": [[1, COLOURS["note"]["blue"]]]})
        self.assertEqual(gradient["stops"], [[1, "blue"]])
        for broken in ("blue", {"stops": 1}, {"stops": ["blue"]}, {"stops": [[1]]}, {"stops": [[1, ["blue"]]]}):
            self.assertEqual(with_colours({"gradient": broken}, "shape"), {"gradient": broken})

    def test_a_highlighter_has_its_own_colours_and_width(self):
        marks = COLOURS["highlight"]
        self.assertEqual(with_colours({"color": "yellow"}, "stroke", True), {"color": marks["yellow"]})
        self.assertEqual(with_colours({"color": "yellow"}, "stroke"), {"color": COLOURS["note"]["yellow"]})
        self.assertEqual(with_colours({"color": "red"}, "stroke", True), {"color": COLOURS["line"]["red"]})
        mark = with_defaults({"type": "stroke", "highlight": True})
        self.assertEqual((mark["color"], mark["width"]), ("yellow", 30))
        pen = with_defaults({"type": "stroke"})
        self.assertEqual((pen["color"], pen["width"]), ("black", 3))

    def test_every_colour_takes_every_name_its_message_offers(self):
        # Each object that can be drawn, with one colour after the other as each name and as none.
        every = {*COLOURS["line"], *COLOURS["note"]}
        seen = set()
        for case in cases("drawable.json"):
            obj = case["object"]
            for key, kind in properties(obj["type"]).items():
                if key not in obj or not (kind.startswith("colour ") or kind == "grids"):
                    continue
                seen.add((obj["type"], key))
                offered = mistakes(coloured(obj, key, "teal"))[key]
                for name in every:
                    with self.subTest(case=case["name"], key=key, name=name):
                        self.assertRegex(offered, r"\b%s\b" % name)
                        self.assertEqual(mistakes(coloured(obj, key, name)), {})
        self.assertEqual(seen, {(kind, "color") for kind in ("shape", "connector", "text", "note", "stroke")} | {("shape", "textColor"), ("shape", "fill"), ("frame", "grids"), ("frame", "fill"), ("frame", "color")})

    def test_defaults_fill_only_what_is_left_out(self):
        note = with_defaults({"type": "note", "w": 90})
        self.assertEqual((note["w"], note["h"], note["color"]), (90, 200, "yellow"))
        self.assertEqual(with_defaults({"type": "mermaid"})["look"], "board")
        self.assertEqual(with_defaults({"type": "mermaid", "look": "plain"})["look"], "plain")

    def test_new_text_is_in_the_sans_font_unless_another_is_named(self):
        for kind in ("shape", "connector", "text", "note"):
            self.assertEqual(with_defaults({"type": kind})["font"], "sans")
        self.assertEqual(with_defaults({"type": "note", "font": "hand"})["font"], "hand")
        self.assertNotIn("font", with_defaults({"type": "frame"}))

    def test_the_points_of_a_stroke_survive_their_compact_text(self):
        points = [0.0, -0.1, 12345.6, -98765.4, 12345.6, 3.3, -0.5, 0.0]
        self.assertEqual(decode_points(encode_points(points)), points)
        for board in newest_boards():
            for obj in board["objects"]:
                if obj["type"] == "stroke":
                    self.assertEqual(encode_points(decode_points(obj["points"])), obj["points"])

    def test_a_stroke_has_a_box(self):
        stroke = {"id": "s", "type": "stroke", "points": encode_points([10, 40, 30, 20]), "color": "#1e1e1e", "width": 3}
        self.assertEqual(box_of(stroke), (10, 20, 20, 20))

    def test_estimates_the_box_of_a_text_with_a_width_from_its_lines(self):
        text = {"id": "t", "type": "text", "x": 0, "y": 0, "text": "a" * 40 + "\n\nb", "size": 20}
        x, y, w, h = box_of(text)
        self.assertEqual((x, y, round(w), h), (0, 0, 450, 75))
        # 450 wide in lines of 200, an empty line and a short one.
        self.assertEqual(box_of({**text, "w": 200}), (0, 0, 200, 125))


if __name__ == "__main__":
    unittest.main()
