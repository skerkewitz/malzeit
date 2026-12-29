"""What the tool warns of after a change, and what it leaves out (room-agent spec, "Warn of what probably looks
wrong")."""

from __future__ import annotations

import time
import unittest

from tests import TOOL  # noqa: F401 - puts the tool on the path

from advice import MOST, estimate, warnings
from board import apply_patches, prepare, steps_of

GRADIENT = {"kind": "linear", "from": [0.5, 0], "to": [0.5, 1], "stops": [[1, "#1971c2"]]}


def shape(name, x, y, w=200, h=100, kind="rect", **more):
    return {"add": {"id": name, "type": "shape", "shape": kind, "x": x, "y": y, "w": w, "h": h, **more}}


def text(name, x, y, words, **more):
    return {"add": {"id": name, "type": "text", "x": x, "y": y, "text": words, **more}}


def line(name, start, end, **more):
    ends = {"start": start, "end": end} if isinstance(start, str) else dict(zip(("x1", "y1", "x2", "y2"), (*start, *end)))
    return {"add": {"id": name, "type": "connector", **ends, **more}}


def frame(name, x, y, w, h, **more):
    return {"add": {"id": name, "type": "frame", "name": name, "x": x, "y": y, "w": w, "h": h, **more}}


class AdviceCase(unittest.TestCase):
    maxDiff = None

    def setUp(self):
        self.board, self.names = [], {}

    def change(self, *patches):
        """Makes a change as the tool does, and gives the whole answer about it."""
        prepared = prepare(self.board, list(patches), None, False, self.names)
        after = apply_patches(self.board, prepared.patches)
        steps = steps_of(self.board, after)
        self.board = after
        self.names.update(prepared.names)
        return warnings(after, steps, {i: name for name, i in self.names.items()})

    def warned(self, *patches):
        return self.change(*patches)["warnings"]

    def assert_one(self, found, *words):
        self.assertEqual(len(found), 1, found)
        for word in words:
            self.assertIn(word, found[0])


class TextTest(AdviceCase):
    def test_text_that_shrinks(self):
        self.assert_one(self.warned(shape("server", 0, 0, 120, 60, text="Orders all changes and keeps the board")), '"server"', "shrunk from 24 to about")

    def test_text_that_fits_or_nearly(self):
        self.assertEqual(self.warned(shape("a", 0, 0, text="Browser"), shape("b", 300, 0, 180, 80, text="Orders all the changes")), [])

    def test_a_note_only_when_it_is_small(self):
        note = {"type": "note", "w": 200, "h": 200, "y": 0}
        self.assertEqual(self.warned({"add": {**note, "x": 0, "text": "The server orders the changes. " * 3}}), [])
        self.assert_one(self.warned({"add": {**note, "id": "full", "x": 300, "text": "The server orders the changes. " * 20}}), '"full"', "shrunk to about")

    def test_text_that_runs_out_of_its_shape(self):
        words = "The server orders the changes, and the last value of a property wins"
        for fit in ("overflow", "grow"):
            self.assert_one(self.warned(shape(fit, 0, 0, 200, 60, text=words, fit=fit)), '"%s"' % fit, "runs out of it", "more height")
            self.board = []
        self.assertEqual(self.warned(shape("room", 0, 0, 200, 160, text=words, fit="overflow")), [])

    def test_text_that_runs_out_of_a_low_shape(self):
        self.assert_one(self.warned(shape("low", 0, 0, 200, 22, text="Gain", fit="overflow")), '"low"', "runs out of it", "more height")

    def test_text_that_runs_out_of_its_frame(self):
        found = self.warned(frame("Code", 0, 0, 300, 200), text("listing", 20, 20, "for each change in the order of the room", frame="Code"))
        self.assert_one(found, '"listing" runs out of its frame "Code" by about')
        self.assertEqual(self.warned({"set": "listing", "props": {"w": 260}}), [])

    def test_a_frame_made_too_small_for_what_it_holds(self):
        self.change(frame("Lane", 0, 0, 900, 400), *(shape("s%d" % n, 40 + 280 * n, 40, frame="Lane") for n in range(3)))
        self.assert_one(self.warned({"set": "Lane", "props": {"h": 100}}), '3 objects run out of their frame "Lane"')

    def full_frame(self):
        """A frame with what looks wrong in every way, and an arrow from it to a box outside."""
        inside = [
            shape("a", 40, 40, frame="Lane", text="Orders all changes and keeps the board in its memory, until it stops"),
            shape("b", 200, 100, frame="Lane"),
            text("title", 500, 180, "Quarterly plan", frame="Lane"),
            shape("wide", 800, 300, frame="Lane"),
            line("through", (450, 195), (780, 195), frame="Lane"),
        ]
        return self.warned(frame("Lane", 0, 0, 900, 600), *inside, shape("box", 1500, 0), line("arrow", "wide", "box"))

    def test_a_frame_moved_with_what_it_holds(self):
        self.assertEqual(len(self.full_frame()), 4)
        self.assertEqual(self.warned({"set": "Lane", "props": {"y": 1000}}), [])
        self.assert_one(self.warned({"set": "Lane", "props": {"x": 800, "y": 50}}), '"Lane" and "box" partly cover each other')

    def test_one_object_with_a_place_of_its_own_in_a_moved_frame(self):
        self.full_frame()
        found = self.warned({"set": "Lane", "props": {"y": 1000}}, {"relative": True, "set": "b", "props": {"x": 700, "y": 250}})
        self.assert_one(found, '"b" and "wide" partly cover each other')

    def test_an_arrow_that_a_moved_frame_pulls_through_a_text(self):
        self.full_frame()
        self.assertEqual(self.warned(text("far", 1200, 400, "In the way")), [])
        self.assert_one(self.warned({"set": "Lane", "props": {"y": 450}}), '"arrow" runs through the text of "far"')


class CoverTest(AdviceCase):
    def test_objects_that_partly_cover_each_other(self):
        self.assert_one(self.warned(shape("a", 0, 0), shape("b", 150, 60)), '"a" and "b" partly cover each other, by about 50 x 40')

    def test_one_inside_the_other_or_side_by_side(self):
        self.assertEqual(self.warned(shape("back", 0, 0, 600, 400), shape("a", 20, 20), text("label", 40, 50, "Server"), shape("b", 220, 20), shape("c", 417, 20, 100)), [])

    def test_the_corners_of_a_round_shape(self):
        # Their boxes cover each other, and the shapes do not.
        self.assertEqual(self.warned(shape("a", 0, 0, kind="diamond"), shape("b", 160, 70, kind="ellipse")), [])

    def test_a_polygon_with_a_dent(self):
        # An L, whose corner at the top right is free.
        corner = [[0, 0], [0.3, 0], [0.3, 0.7], [1, 0.7], [1, 1], [0, 1]]
        self.assertEqual(self.warned(shape("l", 0, 0, 200, 200, "polygon", corners=corner), shape("a", 100, -40, 200, 140)), [])
        self.assert_one(self.warned(shape("b", -100, 60, 150, 60)), '"l"', '"b"')

    def test_a_polygon_with_curves(self):
        # The right side of the first reaches 25 out of its box.
        square = [[0, 0], [1, 0], [1, 1], [0, 1]]
        near = shape("a", 201, 50, 100, 100)
        self.assert_one(self.warned(shape("p", 0, 0, 200, 200, "polygon", corners=square, smooth=[0, 1, 2, 3]), near), '"p"', '"a"')

    def test_a_polygon_without_curves_beside_another_shape(self):
        square = [[0, 0], [1, 0], [1, 1], [0, 1]]
        self.assertEqual(self.warned(shape("p", 0, 0, 200, 200, "polygon", corners=square), shape("a", 201, 50, 100, 100)), [])

    def test_a_group_that_belongs_together(self):
        self.assertEqual(self.warned(shape("a", 0, 0, groups=["icon"]), shape("b", 150, 60, groups=["icon"])), [])
        # Against what is outside it counts once.
        self.assert_one(self.warned(shape("c", 100, 30, 120, 60)), '"c"', "partly cover each other")

    def test_what_lies_in_an_object_that_is_named_already(self):
        found = self.warned(shape("box", 0, 0, 400, 200), shape("inner", 300, 50, 90, 60), shape("across", 330, 40, 300, 100))
        self.assert_one(found, '"across"', '"box"')

    def test_text_within_the_error_of_the_estimate(self):
        size = estimate({**text("t", 0, 0, "Quarterly plan")["add"], "size": 24, "color": "#1e1e1e", "font": "sans"})
        self.assertEqual(self.warned(text("t", 0, 0, "Quarterly plan"), shape("a", round(size["w"]) - 4, 0)), [])
        self.assertEqual(len(self.warned({"set": "a", "props": {"x": round(size["w"]) - 40}})), 1)

    def test_only_what_changed_and_what_it_touches(self):
        self.change(shape("a", 0, 0), shape("b", 150, 60))
        self.assertEqual(self.warned(shape("c", 1000, 0)), [])
        self.assertEqual(self.warned({"set": "a", "props": {"color": "red", "fill": "#a5d8ff"}}), [])
        self.assert_one(self.warned({"set": "c", "props": {"x": 300, "y": 100}}), '"b"', '"c"')


class LabelTest(AdviceCase):
    """Shapes without a fill and an outline, of which only the words are seen (issue #505)."""

    def label(self, name, x, y, words, w=100, h=36, **more):
        return shape(name, x, y, w, h, text=words, textSize=16, outline="none", **more)

    def test_labels_whose_words_do_not_touch(self):
        labels = [self.label("velo", 0, 0, "Env Velo"), self.label("key", 92, 0, "Keytrack")]
        self.assertEqual(self.warned(*labels), [])
        self.board = []
        # The same two with their outlines.
        for patch in labels:
            del patch["add"]["outline"]
        self.assert_one(self.warned(*labels), '"velo" and "key" partly cover each other, by about 8 x 36')

    def test_labels_whose_words_overlap(self):
        self.assert_one(self.warned(self.label("velo", 0, 0, "Env Velo"), self.label("key", 40, 0, "Keytrack")), '"velo" and "key" partly cover each other')

    def test_words_on_the_edge_of_another_object(self):
        self.change(shape("box", 80, 0, 200, 100))
        self.assertEqual(self.warned(self.label("gain", 0, 30, "Gain")), [])
        self.assert_one(self.warned({"set": "gain", "props": {"x": 30}}), '"box" and "gain" partly cover each other')

    def test_a_label_in_a_box(self):
        inside = [self.label("title", 0, 0, "Filter", w=200), self.label("cutoff", -2, 40, "Cutoff", w=60)]
        self.assertEqual(self.warned(shape("box", 0, 0, 200, 100), *inside), [])
        # Words that run out of the label, and with it out of the box, are told once.
        self.assert_one(self.warned(self.label("long", 10, 70, "Orders all changes and keeps the board", w=80, h=30, fit="overflow")), 'the text of "long" runs out of it')

    def test_words_that_are_not_in_the_middle(self):
        near = self.label("near", 130, 0, "Gain", w=60)
        self.assertEqual(self.warned(self.label("left", 0, 0, "Env Velo", w=200, textAlign="left"), near), [])
        self.board = []
        self.assert_one(self.warned(self.label("left", 0, 0, "Env Velo", w=200, textAlign="left"), {"add": {**near["add"], "x": 30}}), '"left" and "near"')
        # At the right the words end at 192.
        beside = self.label("beside", 0, 0, "Gain", w=60)
        self.board = []
        self.assertEqual(self.warned(self.label("right", 0, 0, "Env Velo", w=200, textAlign="right"), beside), [])
        self.board = []
        self.assert_one(self.warned(self.label("right", 0, 0, "Env Velo", w=200, textAlign="right"), {"add": {**beside["add"], "x": 110}}), '"right" and "beside"')

    def test_a_turned_label(self):
        # Its words run downwards in the middle of its box, from about 20 to 80 at x = 50.
        turned = self.label("up", 0, 32, "Env Velo", angle=90)
        self.assertEqual(self.warned(turned, shape("beside", 64, 0, 100, 100), shape("left", -64, 0, 100, 100)), [])
        self.board = []
        self.assert_one(self.warned(turned, shape("below", 0, 60, 100, 100)), '"up" and "below"')

    def test_what_is_seen_counts_whole(self):
        self.change(shape("box", 92, 0, 200, 36))
        gradient = {"kind": "linear", "from": [0.5, 0], "to": [0.5, 1], "stops": [[1, "#1971c2"]]}
        seen = [{"fill": "#a5d8ff"}, {"fill": "#a5d8ff", "gradient": gradient}, {"fill": "#a5d8ff", "shadow": "raised"}, {"outline": "dashed"}]
        for props in seen:
            patch = self.label("velo", 0, 0, "Env Velo")
            patch["add"].update(props)
            self.assert_one(self.warned(patch), '"velo"', '"box"')
            self.change({"remove": "velo"})

    def test_a_shadow_without_a_fill_is_not_drawn(self):
        self.change(self.label("velo", 0, 100, "Env Velo", shadow="raised"), shape("box", 92, 0, 200, 36))
        self.assertEqual(self.warned({"set": "velo", "props": {"y": 0}}), [])
        # With a fill it is, and so is the form.
        self.assert_one(self.warned({"set": "velo", "props": {"fill": "#a5d8ff"}}), '"velo" and "box" partly cover each other')

    def test_without_words_the_outline_is_drawn(self):
        for words in ("", "  "):
            found = self.warned(self.label("empty", 0, 0, words), shape("box", 92, 0, 200, 36))
            self.assert_one([w for w in found if "cover" in w], '"empty" and "box"')
            self.board = []

    def test_a_label_at_the_edge_of_its_frame(self):
        self.assertEqual(self.warned(frame("Synth", 0, 0, 300, 200), self.label("gain", 220, 0, "Gain", frame="Synth")), [])
        self.assert_one(self.warned({"set": "gain", "props": {"x": 260}}), '"gain" runs out of its frame "Synth"')

    def test_a_label_that_gets_a_fill(self):
        words = "Orders all changes and keeps the board in its memory, until it stops"
        self.change(self.label("velo", 0, 0, words), shape("box", 95, 0, 200, 36), frame("Synth", 0, 100, 300, 200), self.label("gain", 220, 120, "Gain", frame="Synth"))
        # Not that its text is shrunk, which was told before.
        self.assert_one(self.warned({"set": "velo", "props": {"fill": "#a5d8ff"}}), '"velo" and "box" partly cover each other')
        self.assert_one(self.warned({"set": "gain", "props": {"outline": None}}), '"gain" runs out of its frame "Synth"')
        self.assertEqual(self.warned({"set": "gain", "props": {"fill": "#a5d8ff"}}), [])


class NoFillTest(AdviceCase):
    """What a shape or a frame is drawn with, or without, against what was asked for, as it has no fill (issue #525)."""

    LINED = 'is drawn with a solid outline despite "outline": "none", as it has neither a fill nor a text: give it a fill, or leave it out'

    def test_an_empty_shape_without_an_outline(self):
        for words in ({}, {"text": "  "}):
            self.assertEqual(self.warned(shape("off", 0, 0, 80, 40, outline="none", **words)), ['"off" ' + self.LINED])
            self.board = []

    def test_where_none_counts(self):
        found = self.warned(
            shape("filled", 0, 0, outline="none", fill="#a5d8ff", shadow="raised", gradient=GRADIENT),
            shape("label", 300, 0, outline="none", text="Gain"),
            shape("pie", 600, 0, kind="arc", outline="none", fill="#a5d8ff"),
            frame("Screen", 900, 0, 200, 200, outline="none"),
            shape("dashed", 1200, 0, outline="dashed"),
        )
        self.assertEqual(found, [])

    def test_a_change_that_takes_the_last_away(self):
        for props, change in (({"outline": "none", "fill": "#a5d8ff"}, {"fill": None}), ({"outline": "none", "text": "Gain"}, {"text": None}), ({}, {"outline": "none"})):
            self.assertEqual(self.warned(shape("off", 0, 0, **props)), [])
            self.assertEqual(self.warned({"set": "off", "props": change}), ['"off" ' + self.LINED])
            self.board = []

    def test_not_again_what_was_so_before(self):
        self.change(shape("off", 0, 0, outline="none", shadow="raised"), shape("other", 400, 0))
        for props in ({"x": 100}, {"w": 120}, {"color": "#1971c2"}, {"shadow": "sunken"}):
            self.assertEqual(self.warned({"set": "off", "props": props}), [])
        self.assertEqual(self.warned({"set": "other", "props": {"y": 200}}), [])
        # Only what is new: that its shadow is not drawn was told before.
        self.change({"set": "off", "props": {"text": "Gain"}})
        self.assertEqual(self.warned({"set": "off", "props": {"text": None}}), ['"off" ' + self.LINED])

    def test_an_arc_counts_only_with_a_fill(self):
        self.assert_one(self.warned(shape("knob", 0, 0, 200, 200, "arc", outline="none", text="7")), '"knob" is drawn with a solid outline', "as it has no fill: give it a fill, or leave it out")

    def test_a_frame(self):
        lined = '"Screen" is drawn with its line despite "outline": "none", as it has no fill: give it a fill'
        self.assertEqual(self.warned(frame("Screen", 0, 0, 400, 300, fill="none", outline="none")), [lined])
        self.change({"set": "Screen", "props": {"fill": None}})
        self.assertEqual(self.warned({"set": "Screen", "props": {"fill": "none"}}), [lined])
        self.assertEqual(self.warned(frame("Lane", 500, 0, 400, 300, fill="none", gradient=GRADIENT)), ['"Lane" is drawn without its gradient, as it has no fill: give it one'])
        # A frame without a fill of its own is white.
        self.assertEqual(self.warned(frame("White", 1000, 0, 400, 300, gradient=GRADIENT)), [])

    def test_a_shadow_and_a_gradient_in_the_same_warning(self):
        both = {"shadow": "raised", "gradient": GRADIENT}
        self.assert_one(self.warned(shape("off", 0, 0, outline="none", **both)), '"off" is drawn with a solid outline despite "outline": "none" and without its shadow and its gradient, as it has neither')

    def test_a_shadow_or_a_gradient_alone(self):
        self.assertEqual(self.warned(shape("a", 0, 0, shadow="raised")), ['"a" is drawn without its shadow, as it has no fill: give it one'])
        self.assertEqual(self.warned(shape("b", 300, 0, gradient=GRADIENT)), ['"b" is drawn without its gradient, as it has no fill: give it one'])
        self.assertEqual(self.warned({"set": "a", "props": {"fill": "#a5d8ff"}}), [])

    def test_its_place_among_the_others(self):
        found = self.warned(
            shape("plain", 0, 300, shadow="raised"), shape("off", 300, 300, outline="none"), shape("a", 0, 0, 100), shape("b", 800, 0, 100),
            text("heading", 400, 35, "A loop"), line("asks", "a", "b"), frame("Lane", 0, 600, 300, 200), shape("wide", 200, 650, frame="Lane"),
        )  # fmt: skip
        self.assertEqual([next(w for w in ("runs out", "solid outline", "runs through", "without its shadow") if w in line) for line in found], ["runs out", "solid outline", "runs through", "without its shadow"])

    def test_an_object_without_a_name_of_the_agent(self):
        self.board = [{"id": "3f2a91bc-0", "type": "shape", "shape": "rect", "x": 0, "y": 0, "w": 80, "h": 40, "color": "#1e1e1e", "width": 2, "fill": "#a5d8ff", "outline": "none"}]
        self.assertEqual(self.warned({"set": "3f2a", "props": {"fill": None}}), ["the shape 3f2a91bc " + self.LINED])


class ThroughTest(AdviceCase):
    def setUp(self):
        super().setUp()
        self.change(shape("a", 0, 0, 100), shape("b", 800, 0, 100))

    def test_through_the_text_of_a_shape(self):
        self.assert_one(self.warned(shape("middle", 350, 0, text="Server"), line("asks", "a", "b")), '"asks" runs through the text of "middle"')

    def test_through_a_free_text(self):
        self.assert_one(self.warned(line("asks", "a", "b"), text("heading", 400, 35, "A loop")), '"asks" runs through the text of "heading"')

    def test_through_the_text_of_another_connector(self):
        self.assert_one(self.warned(line("asks", "a", "b", text="reads"), line("other", (450, -200), (450, 300))), '"other" runs through the text of "asks"')

    def test_not_when_it_ends_there(self):
        self.assertEqual(self.warned(shape("middle", 350, 0, text="Server"), line("to", "a", "middle"), line("from", "middle", "b"), text("t", 1100, 35, "Free"), line("free", "b", "t")), [])

    def test_beside_a_text_or_between_its_lines(self):
        self.assertEqual(self.warned(line("asks", "a", "b", text="reads"), text("above", 200, 12, "Just above"), text("below", 600, 54, "Just below")), [])

    def test_behind_a_filled_shape(self):
        self.assertEqual(self.warned(line("asks", "a", "b"), shape("middle", 350, 0, text="Server", fill="#a5d8ff")), [])
        self.assertEqual(len(self.warned({"set": "middle", "props": {"fill": "#a5d8ff80", "x": 360}})), 1)

    def test_behind_a_gradient_that_is_see_through_at_its_end(self):
        gradient = {"kind": "linear", "from": [0.5, 0], "to": [0.5, 1], "stops": [[1, "#1971c2"]]}
        self.assertEqual(self.warned(line("asks", "a", "b"), shape("middle", 350, 0, text="Server", fill="#a5d8ff", gradient=gradient)), [])
        self.assertEqual(len(self.warned({"set": "middle", "props": {"x": 360, "gradient": {**gradient, "stops": [[1, "#1971c200"]]}}})), 1)

    def test_words_at_an_angle_are_where_they_are_on_the_board(self):
        # Upright this text is below the line, and running upwards it lies across it.
        self.change(line("asks", "a", "b"))
        self.assertEqual(self.warned(text("up", 200, 100, "A label that runs upwards")), [])
        self.assert_one(self.warned({"set": "up", "props": {"angle": 270}}), '"asks" runs through the text of "up"')
        # The other way round for a line beside the words of a shape.
        self.assertEqual(self.warned(line("down", (640, 60), (640, 400)), shape("wide", 540, 200, 200, 100, text="Rooms", textAlign="left")), [])
        self.assert_one(self.warned({"set": "wide", "props": {"angle": 90}}), '"down" runs through the text of "wide"')

    def test_a_connector_that_follows_a_moved_object(self):
        self.change(text("t", 400, 300, "Free"), line("asks", "a", "b"))
        self.assert_one(self.warned({"set": "b", "props": {"y": 540}}), '"asks" runs through the text of "t"')

    def test_an_elbow_goes_round(self):
        self.assertEqual(self.warned(shape("middle", 350, 0, text="Server"), line("asks", "a", "b", route="elbow", legs=[{"axis": "x", "t": 0, "d": 130}, {"axis": "y", "t": 0, "d": 200}, {"axis": "x", "t": 1, "d": -30}])), [])


class ListTest(AdviceCase):
    def test_the_worst_first_and_the_rest_counted(self):
        boxes = [shape("s%d" % n, 300 * n, 0, 100, 40, text="Orders the changes " * (1 + n % 7)) for n in range(MOST + 10)]
        answer = self.change(*boxes)
        self.assertEqual(len(answer["warnings"]), MOST)
        self.assertEqual(answer["more_warnings"], 10)
        sizes = [int(w.split("to about ")[1].split(":")[0]) for w in answer["warnings"]]
        self.assertEqual(sizes, sorted(sizes))

    def test_objects_without_a_name_of_the_agent(self):
        self.board = [
            {"id": "3f2a91bc-0", "type": "note", "x": 0, "y": 0, "w": 200, "h": 200, "text": "Ask Tom about\nthe release next week", "color": "#ffec99"},
            {"id": "77777777-0", "type": "frame", "x": 1000, "y": 0, "w": 200, "h": 200, "name": "Checkout"},
        ]
        self.assert_one(self.warned(shape("a", 150, 150)), 'the note 3f2a91bc ("Ask Tom about the relea…")')
        self.assert_one(self.warned(shape("b", 1150, 20)), 'the frame 77777777 ("Checkout")')

    def test_what_a_newer_malzeit_has_is_left_out(self):
        star = {"type": "shape", "shape": "star", "x": 0, "y": 0, "w": 200, "h": 100, "color": "#1e1e1e", "width": 2, "text": "Server"}
        self.board = [{**star, "id": "star"}, {"id": "new", "type": "sound", "x": 0}, {**star, "id": "odd", "shape": "rect", "w": "wide"}]
        self.assertEqual(self.warned(shape("a", 150, 60), line("through", (-100, 50), (300, 50))), [])
        self.assertIsNone(estimate(self.board[0]))

    def test_a_shape_the_rules_know_and_the_measuring_does_not(self):
        from objects import WORDS

        WORDS["shape"].append("star")
        self.addCleanup(WORDS["shape"].remove, "star")
        self.assertEqual(self.warned(shape("star", 0, 0, 40, 40, "star", text="Orders the changes"), shape("a", 20, 20), line("at", "star", "a", text="reads")), [])

    def test_nothing_changed_or_removed(self):
        self.change(shape("a", 0, 0), shape("b", 150, 60))
        self.assertEqual(self.change({"remove": "b"}), {"warnings": []})


class SpeedTest(AdviceCase):
    def test_a_board_of_2000_objects(self):
        patches = []
        for n in range(400):
            x, y = n % 20 * 600, n // 20 * 400
            patches += [shape("a%d" % n, x, y, text="Server"), shape("b%d" % n, x + 350, y, kind="ellipse", text="Browser"), text("t%d" % n, x, y + 150, "What the server orders", w=200)]
            patches += [line("c%d" % n, "a%d" % n, "b%d" % n, text="asks", route="elbow"), {"add": {"type": "note", "x": x + 350, "y": y + 150, "text": "# Plan\n- one\n- two", "markdown": True}}]
        self.assertEqual(self.warned(*patches), [])
        self.assertEqual(len(self.board), 2000)
        started = time.process_time()
        self.assertEqual(len(self.warned(shape("new", 100, 50))), 1)
        # About a quarter of a second; far more would be a search of everything for everything.
        self.assertLess(time.process_time() - started, 5)


if __name__ == "__main__":
    unittest.main()
