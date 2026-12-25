# Design

## Context

A polygon holds its corners as shares of its box (ADR-6J0Z795P). How it holds its smooth corners, why the curve is worked out on the board and
what its box is, is in ADR-6J4ZK2WZ.

## Goals / Non-Goals

**Goals:** areas under curves, waves, drops and simple icons, with everything a shape can do. **Non-Goals:** Bezier handles, a pen tool, curved sides on other shapes.

## Decisions

**One function gives the outline.** `shapePaths` returns it for a polygon as for every kind, with a cubic curve for each side that has a smooth
corner. The painters, both exports, hits, connectors, the selection box, and a gradient or shadow drawn later, get the curve from there.

**The curve of the connectors, written as a cubic.** A side is the centripetal Catmull-Rom curve through the corner before it, its two corners
and the one after it. A sharp corner ends the curve as the end of a connector does. Written as a cubic Bezier curve it is the same line, and
canvas and SVG draw it without cutting it up. A test compares both.

**Corners on the board carry their mark.** `cornerPoints` gives the corners with `smooth` where they are, and `polygonThrough` makes the two lists
of them again. So whatever adds, moves or removes a corner cannot forget to shift the places.

**The box is that of the corners.** Shares, resizing and snapping go on as they are. What is drawn outside counts wherever something asks what is
drawn: hits, the exported area, the selection box and the lasso, what a frame hides, and the sheet a see-through shape is drawn on. At an angle that is
no quarter turn, the upright box around the polygon is that of the drawn outline, as for every shape.

**The room for text** is found as for straight sides: the area is cut into cells, and the largest rectangle of cells that no part of the
outline crosses is taken. The cells reach as far as the outline does. A curve does not keep its form in shares when the box is stretched, so the room
is worked out for each size.

**Ends of connectors** stay where they are on the board as long as that is inside the outline. This rule moves out of the Select tool, since the
inspector switches corners as well.

**The nearest handle is taken** where a bulge brings the handle of a side close to the rotate handle, a connect dot or the frame.

## Risks / Trade-offs

- [Two people change corners at the same time] → `smooth` travels with `corners` as part of the place and size, so one change lands whole.
- [A place in `smooth` beyond the last corner, from another program] → It is kept and not drawn, as corners on another kind are.
- [A sharp turn between close corners makes the curve swing out] → The centripetal form keeps it free of loops at the corners; two sides may still cross, and the even-odd rule holds.
