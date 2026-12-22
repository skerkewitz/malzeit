# Design

## Context

A connector stores its ends, bends and route; its way is derived at each draw and kept beside the
object (ADR-6HRMMRE9). Shapes, texts and notes have one text each, with a writer that opens a field
over the object, a shared Markdown layout and a question when someone else changed the text.

## Goals / Non-Goals

**Goals:**
- Three texts that never drift from their connector.
- Two people can write at different places of one connector.

**Non-Goals:**
- Dragging the texts at the ends, or a text away from the line.
- Texts that turn with the line.
- Ticking boxes in a connector's texts.
- Moving existing loose texts onto connectors.

## Decisions

The choices and their alternatives are in ADR-6HXBF8E1. How they are built:

**Three properties and one stored place.** `text`, `startText`, `endText`, `textAt`, `textSize` and
`markdown`, each left out at its default, so an arrow without texts is stored as before.

**The layout is a function of the geometry.** `connectorTexts` takes the derived way, the outlines
of the objects the ends stick to and the texts, and returns the parts of the line to draw and a box
for each text. Drawing, bounds, hit testing, the eraser and the exports all use it, so they agree.
The result is kept per object like the geometry.

**The gap is computed along the way.** The part of the way inside the text's box, widened by 4 units,
is left out. At least 12 units of line and the head stay at each end; the text moves along the line
to the nearest place that allows it. Where none does, the text goes beside the line.

**Texts beside the line look for room.** Near the end, first above a horizontal or right of a vertical
line, then on the other side, then further away, the first place wins that is clear of the line, the
heads, the outlines of the stuck objects and the other texts.

**The board does not change while writing.** The writer hands the typed text to the drawing, so the gap
grows while typing, and records one patch of one property when it closes.

## Risks / Trade-offs

- [A text beside the line can change sides while a box is dragged] → the order of places is fixed, so
  the same layout always gives the same place on every board.
- [The text covers the bend handle in the middle] → the handle shows just below the text.
- [A double-click on a line inside an unfilled shape used to write in the shape] → only within reach
  of the line itself; the rest of the inside still opens the shape.
