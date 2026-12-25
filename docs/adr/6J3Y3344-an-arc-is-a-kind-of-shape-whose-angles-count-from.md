# ADR-6J3Y3344: An arc is a kind of shape whose angles count from the top, clockwise

**Context.** The value ring around a knob, gauges, progress rings and pie charts need a part of an ellipse (issue #413).
Shapes have a box, and resizing, snapping, text, connectors and the tidying commands work from it (ADR-6HPC35GD).

**Decision.** An arc is a kind of the object `shape`, `arc`, with three properties of its own: `arcStart` and `arcEnd` in
degrees from 0 to below 360, and `hole`, a share of the radius from 0 to below 1. The angles count from the top, clockwise,
as on a clock. Each is left out at its default: 225, 135 and 0, the range of a knob without a hole. This is part of format
version 20.

- The arc runs clockwise from its start to its end. Where both are the same it is the full ring, never nothing.
- Without a fill it is an open line. With one it is a pie piece, or with a hole a ring segment, and its outline goes all
  the way round. The hole of an arc without a fill is kept and does not count.
- The box is that of the whole ellipse. The angles are measured on a circle that is stretched with the box, so a resized
  arc is the same picture stretched. Text, snapping, aligning and selecting by a box go by that ellipse; hits and
  connectors go by what is drawn.
- None as an outline does not count for an arc without a fill, even with a text: the arc is nothing but its line. This is the
  rule of ADR-6J3V3P0S, for a shape whose text does not stand for it.
- An end of a connector whose place in the box is not on what is drawn goes to the nearest place that is. The place itself stays in
  the object, so the end comes back when the arc grows again. An end at its exact place (ADR-6J0Y2S6V) stays there.

**Alternatives.** The box around what is drawn: each new angle would move the object, and the value of a gauge would not
stay in its middle. Angles from the right, as in canvas and SVG: nobody reads a knob that way. A start and a length: the end is what
people drag and what a value sets, and two people who change one end each would get in each other's way. A true angle in a
stretched ellipse: resizing would have to change the angles. 360 as an end for the full ring: two ways to say the same.

**Consequences.** An arc can have a good part of its box empty, and the frame of its selection shows that. A full ring with a
hole is one outline that goes in to the hole and out again at the same place; the code that looks for the way out of an outline has to pass
over that seam. `hole` on another kind, as when two changes meet in a room, is kept and not drawn. When shapes can be
rotated, the rotation is a property of its own beside the two angles.
