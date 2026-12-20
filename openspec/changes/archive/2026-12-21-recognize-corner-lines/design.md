# Design

## Context

`recognize()` in `web/src/engine/recognize.ts` tries, in order: closed strokes against a
rectangle and an ellipse fitted to their box; open strokes as a line, then as an arrow drawn in
one stroke. Everything else stays a stroke. Connectors now hold control points relative to their
ends (ADR-6HRZN130), so a line with corners needs no new object.

## Goals / Non-Goals

**Goals:** recognise strokes of a few straight runs; never make recognition worse for the shapes
it knows; keep handwriting, ticks and heads drawn on their own as strokes.

**Non-Goals:** straightening nearly horizontal or vertical runs to the axes (grid and snapping,
0.5.0); curves through points from pen strokes; a head drawn in the same stroke as a line with
corners.

## Decisions

### The recogniser: split, merge, check, straighten

1. Ramer–Douglas–Peucker splits the stroke at a tolerance of `straightness` times the larger
   side of its box.
2. Split points where the way turns by less than `minTurn` (30°) are dropped again, so the
   smoothing's gentle bends make no corners.
3. The result is refused when it has no corner or more than `maxCorners` (4: a box started in the
   middle of a side), when a run is shorter than `minRun` (an eighth) of the stroke or shorter
   than twice `minSize` on screen (48 pixels: handwriting, ticks, a head on its own), when a run
   is not straight by the line test (leaving out the tenth at each end, which the smoothing
   rounds), or when a corner turns by more than 150° (a scribble back and forth).
4. Each run is straightened along the line that fits its middle three fifths (principal axis);
   corners are where neighbouring lines cross, or the stroke's own corner point when the
   crossing lies far off. The ends are the stroke's ends projected onto the first and last line,
   so a gap stays as drawn.

The three new tolerances join the tuning panel; `minSize` and `straightness` are reused.

### Order

Open strokes: line, arrow in one stroke, then line with corners. Closed strokes: rectangle; then
a line with corners if every corner turns by at least 60°; then ellipse; then a line with corners
with gentler corners. Without the second step a box with leaning sides passes the ellipse test,
which measures only the average distance from an ellipse. A real ellipse cut into straight runs
turns by 45° or less at each cut, so it never takes that step.

### The connector

`shapeObject` builds a straight connector from the first to the last point; each corner is a
control point whose `t` is its share of the way along the line and whose offset is the rest. Its
ends stick to what they are on, as a recognised line's do.

### Heads

`headEnd` takes the line's control points into account: the head must open back along the
segment at its end, and be short against that segment. Tidy up still offers a stroke recognised
as a line with one corner (a large V) as a head, so a V drawn at a selected line's end makes an
arrow rather than a second line.

## Risks / Trade-offs

- [A deliberately drawn zigzag of small steps stays a stroke] → the 48-pixel run is a starting
  value; the tuning panel changes it.
- [A rough box with sides that lean only a little still becomes an upright rectangle] → the
  rectangle keeps priority, as the issue asks.
- [The values were chosen from synthetic strokes, not from drawing with a mouse in the app] →
  the owner tries them before the change is merged; they are in the tuning panel.
