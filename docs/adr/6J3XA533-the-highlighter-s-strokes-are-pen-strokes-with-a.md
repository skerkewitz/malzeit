# ADR-6J3XA533: The highlighter's strokes are pen strokes with a mark, and multiply with what lies below them

**Context.** A highlighter is for text and pictures that are already on the board (issue #348), and it is only of use when
what it marks stays readable. The pen's strokes already have points, smoothing, selection, erasing and the way through
files and rooms. Their colours can be see-through, but such a colour is painted over the text and greys it, and a
stroke below the text would be hidden by a note, a filled shape or a screenshot.

**Decision.** A highlighter's stroke is a `stroke` with `highlight: true`; pen strokes leave the property out. It is part of
file format version 20. It is drawn at its place in the drawing order with the colours multiplied: on the canvas through
`globalCompositeOperation`, in an SVG through a group with `mix-blend-mode: multiply`. What is being drawn lies on a canvas
above the board, where there is nothing to multiply with, so the highlighter draws on a third canvas that the browser
multiplies as a whole and that exists only during the drag. Its colour and width are kept apart from the pen's.

**Alternatives.** An object type of its own: every place that handles strokes would have to name both, for one difference in
drawing. A see-through colour: text loses contrast, and a stroke that is drawn in parts gets darker at the seams. A
stroke behind everything: it vanishes behind whatever has a fill, screenshots above all. Darkening (`darken`), which also
keeps black text: over a fill that is darker than the mark in every channel nothing changes at all, so marks vanish sooner,
and overlapping marks look like one.

**Consequences.** A mark on a dark fill can hardly be seen, as with ink. A program that shows SVG without blend modes paints
the mark opaque and hides what it marks; browsers show it as the board does, and a PNG is right everywhere. Multiplying
costs time: in the browser of the tests, which draws without a graphics card, panning a board with 100 marks in view ran at 40 frames a
second against 50 with the same strokes from the pen, and with 1000 in view at 5 against 7. Whatever draws an object has
to offer `multiplied` (`web/src/engine/painter.ts`).
