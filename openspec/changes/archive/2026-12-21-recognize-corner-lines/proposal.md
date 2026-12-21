# Proposal

## Why

A pen stroke made of a few straight runs with clear corners, such as an L, a U, a zigzag or a
sloppy box that is not closed or not rectangular, stays a rough stroke today: recognition knows
only lines, arrows, rectangles and ellipses, and a box with leaning sides is refused ("A tilted
box"). Since connectors run through control points (change `connector-control-points`,
ADR-6HRZN130), one line can hold all segments (issue #120).

## What Changes

- Live recognition and Tidy up turn such a stroke into one straight connector through control
  points at its corners: each run straightened, the corners sharp, a gap left open. A tilted
  box becomes such a line instead of staying as drawn.
- Shapes recognition already knows keep priority: a stroke that fits a rectangle, a line or an
  arrow still becomes one. A closed stroke whose corners all turn sharply is a line with corners
  before it is an ellipse, so a box drawn with leaning sides is not taken for one.
- Handwriting and scribbles stay strokes: at most four corners, every run straight, at least a
  share of the stroke and at least twice the smallest shape size on screen, and no turn so sharp that
  the stroke doubles back. The limits are in the tuning panel.
- A head drawn as the next stroke at an end of a line with corners, or selected with it for Tidy
  up, makes it an arrow with control points, aimed along its last segment.
- Segments that are nearly horizontal or vertical are not straightened to the axes; that is left
  to grid and snapping (milestone 0.5.0).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-recognition`: a new kind of result, the line with corners; "A tilted box" turned round;
  Tidy up and two-stroke arrows include it.

## Impact

- `web/src/engine/recognize.ts` (the recognizer and three new settings), `web/src/engine/tidy.ts`
  (the connector with control points; V-shaped strokes still pair as heads),
  `web/src/ui/TuningPanel.svelte` (the settings).
- Tests in `web/tests/recognize.test.ts` and `web/tests/tidy.test.ts`, browser tests in
  `web/e2e/recognition.spec.ts`.
- No format change: the result is a connector with `via`, which format 6 holds.
