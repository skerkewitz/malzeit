# Design

## Context

Lines and arrows are two object types, `line` and `arrow`, with two ends (`x1`, `y1`, `x2`,
`y2`), a colour, a width and an optional binding per end (`start`, `end`). Each browser puts a
bound end on its target after every change to the board (ADR-6HRMMRE9), and the server knows
only how to add, remove and set objects (ADR-6HPH4VR6). Files are at format version 4 (#33).
The prototype on this branch settled how connectors feel; the answers are in the proposal.

## Goals / Non-Goals

**Goals:**

- One object type whose look is a handful of properties, each set on its own, so that the last
  value wins in a room as for any other property (ADR-6HM0645P).
- Everything that follows from the ends and the targets (the route's corners, the curve, where
  the line stops at an outline, the heads' direction) is derived on every board, as bound ends
  are.

**Non-Goals:**

- Routing around other objects, connectors with more than one bend, S-curves, labels on
  connectors, and ends that snap to fixed points of a shape. They can come later as further
  optional properties.
- Curves for shapes. The curve code here is small and kept apart so shapes can use it when
  they get curves; this change does not give shapes curves.

## Decisions

**One `connector` type.** `{ id, type: "connector", x1, y1, x2, y2, color, width, start?, end?,
startHead?, endHead?, dash?, route?, bend? }`. Properties at their default are left out: no
heads, solid, straight, no bend. Head values are `arrow`, `triangle`, `hollow-triangle`,
`diamond`, `hollow-diamond`, `circle` and `bar`; `dash` is `dashed` or `dotted`; `route` is
`elbow` or `curve`. Keeping `line` and `arrow` as two types with the new properties was the
alternative: every rule would ask for both, and an arrow without its head would be a line with
the wrong name.

**A curve is one number.** `bend` is the signed distance in canvas units by which the middle of
the connector lies off the straight line between its ends, to the left of the way from start
to end. A curve is the one quadratic Bézier through that middle point; an elbow uses the same
number as the offset of its middle segment from the middle between its ends. Because it is
measured from the ends, a bend follows them when targets move, and one property means one last
value in a room. Lists of points (as Excalidraw keeps) would need the points moved when a target
moves, which is a change someone sends and others race (ADR-6HRMMRE9 rules that out), and set
as a whole they lose a colleague's concurrent edit. A share of the length instead of canvas
units would make the curve deeper when an end moves away, which the prototype showed as
surprising. ADR-6HRP3AY2 records this, amending ADR-6HK9Y5RS.

**Elbows are derived, not stored.** Each end leaves along a direction: a bound end from the
side of its target's box nearest the stuck point (the smallest of `fx`, `1 - fx`, `fy`,
`1 - fy`), a free end along the larger of the two distances to the other end. A bound end
first runs 24 canvas units straight out of the outline. When both directions are horizontal (or
both vertical) the middle segment runs across at the middle plus `bend`; when one is horizontal
and the other vertical there is one corner and no bend handle.

**Ends drawn up to the outline, derived at drawing time.** The stored end stays the stuck point.
When drawing, exporting or hit testing, the path is cut where it first leaves the target's
outline (the shape's polygon, or the box of a note, text, diagram or image), walking from the
stuck end. An end whose point lies outside the outline is not cut. Each browser derives the
cut paths after every change to its board, right after it places the bound ends, and keeps them
beside the objects; drawing, export, hit tests and bounds read them, so a click inside a shape
does not hit the hidden part of a connector stuck to it. Hollow heads, filled
triangles, diamonds and circles end the line at their back, so a hollow head shows the board.

**Format version 5 with migration.** `FORMAT_VERSION` becomes 5. `checkedObject` takes
`connector`, and also `line` and `arrow` from any version: a `line` becomes a connector without
heads, an `arrow` one with `endHead: "arrow"` unless the object holds an `endHead`. The second
case covers rooms: a room whose board an older malzeit began still holds `line` and `arrow`
objects after a newer browser raised its version (ADR-6HR66APX), and the server never changes a
type.

**Removing a head writes `none`.** When a head is changed to none, the browser sets it to
`"none"` rather than removing the property, if the connector had a head there. On a `connector`
both mean no head; on an old `arrow` in a room, a missing `endHead` means the open arrow, so
removing the property would bring the head back for someone who joins later. Reading drops a
`"none"` from a `connector`, so files keep the short form.

**The tool.** The engine keeps the tool names `line` and `arrow`; both draw connectors. The style
holds the connector style (heads, dash, route) and the kind last chosen, and picking a kind sets
the heads to that kind's defaults. New curves start with a bend of a fifth of their length, so
the first curve drawn looks curved.

## Risks / Trade-offs

- [Cutting at the outline depends on the target's measured box for texts] → the same as bound
  ends today (ADR-6HRMMRE9 accepts it); the stored end does not depend on it.
- [A `"none"` head is two spellings of one value] → read normalises it on connectors; only the
  server's copy of a room keeps it.
- [Deriving routes and cuts on every frame costs time on large boards] → the work is a few
  segment tests per connector; the benchmark of ADR-6HPH4XF4 is run before and after.

## Migration Plan

Older files and kept boards are read as connectors and saved in version 5. The format 4
fixtures stay and gain the step to connectors in `expectedObjects`; a set of version 5 fixtures
is made with this change's build. Malzeit 0.2.0 and older already refuse version 3 and up.
