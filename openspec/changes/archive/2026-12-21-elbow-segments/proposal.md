# Proposal

## Why

An elbow has at most three segments and one handle, so it cannot go round something in its way
(issue #119). Miro's elbowed lines and FigJam's bent connectors both can.

## What Changes

- Every segment of a selected elbow has a handle. A middle segment slides sideways; moving the
  first or last one adds segments. The elbow stays horizontal and vertical throughout.
- A segment moved in line with a parallel neighbour joins it, which takes segments away again.
- Dragging the body of a stuck elbow moves the segment it was grabbed by, also on an elbow with one
  turn.
- **BREAKING** for older versions: boards are written in format version 7.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `move-and-resize`: new "Shape an elbow by its segments" and "Join an elbow's segments"; changed
  "Shape a connector with control points", "Where a connector's handles sit" and "Reshape a stuck
  connector by dragging it".
- `connectors`: new "An elbow keeps its segments"; "Control points follow their ends" and
  "Control points and the route" follow.
- `selection`: "The selection shows" has the handles of an elbow's segments.
- `undo-history`: "One change for reshaping a connector" names them.

## Impact

`web/src/engine/connectorPath.ts`, `types.ts`, `format.ts`, `transform.ts`, `style.ts`,
`tools/handles.ts` and `tools/select.ts`; a case for the server's and the browser's room tests;
boards of 0.3.1 and of this version as fixtures.
