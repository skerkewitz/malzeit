# Proposal

## Why

A connector bends once: its data holds one `bend` distance (ADR-6HRP3AY2), so a flowchart line
that runs right, up and right again around a box cannot be drawn with a straight or curved
connector, and a bend cannot be taken out again (issue #117). And a selected connector stuck to
two boxes that is dragged by a slip of the mouse moves and comes off both, which a colleague in a
room cannot even undo for its owner (issue #118, ADR-6HM0645P). The brainstorm
`docs/brainstorm/connector-control-points_2026-12-20.md` weighed the ideas; Stefan chose
elastic control points, Miro's gestures and a body drag that reshapes, for milestone 0.3.1.

## What Changes

- A straight or curved connector runs through any number of control points. Straight means
  sharp corners at the points; curve means a smooth line that passes through each of them. The
  route picker switches between the two and keeps the points.
- A selected connector shows a handle on each control point and a smaller one in the middle of
  each segment. Dragging a segment's handle makes a new point there; dragging a point moves it;
  double-clicking a point removes it. Segment handles are hidden on segments too short for them.
- The points follow the ends elastically: a point near the start moves with the start, a point
  near the end with the end, so moving one box bends only the part of the line near it.
- The elbow route stays as it is, with its one handle that slides the middle segment.
- Dragging the body of a single selected connector that sticks to an object at one or both ends
  reshapes it: a control point is made where it was grabbed and follows the pointer; on an elbow
  the drag slides its middle segment. Its ends stay stuck. A connector with no stuck end still
  moves as a whole, and one moved together with the objects it sticks to stays stuck.
- **BREAKING** for older malzeit only: boards are saved in file format version 6, which malzeit
  0.3.0 refuses as written by a newer malzeit. A curve of format 5 is read as a curve through
  one point, the middle of its old bend.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: routes run through control points; "A bend follows its ends" becomes elastic
  control points; "Unstick" no longer detaches a connector dragged on its own when an end sticks.
- `move-and-resize`: "Bend a connector" becomes adding, moving and removing control points, and
  the reshaping body drag.
- `selection`: a single selected connector shows point and segment handles.
- `board-files`: format 5 curves open as curves through one point.
- `undo-history`: "One change for a bend" becomes one change for every way of reshaping a
  connector, and for removing a point.

Specs with no change: eraser, drawing-style, quick-bar, inspector (the route picker already
exists; only what its values mean changes, in `connectors`), clipboard, shared-board (the point list is one property; the last edit
wins, as for every property), board-export (exports draw the line as it is drawn).

## Impact

- `web/src/engine/`: `types.ts` (the `via` list), `connectorPath.ts` (paths through points,
  handles), `tools/select.ts` and `tools/handles.ts` (gestures and their drawing), `style.ts`
  (route changes), `transform.ts` (scaling the points), `format.ts` (version 6, checks),
  `tidy.ts` (an arrow made from a line keeps its points).
- Tests in `web/tests/`, browser tests in `web/e2e/`, a shared room case in `testdata/rooms/`.
- A new decision record that supersedes ADR-6HRP3AY2: a connector holds a list of points stored
  relative to its ends.
- Docs: `docs/missing-features.md`, `docs/ui-philosophy.md` if the handles count as controls,
  `docs/vision.md` (0.3.1).
