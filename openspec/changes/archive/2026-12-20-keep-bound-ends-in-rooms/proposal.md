# Proposal

## Why

An end of a line or arrow stuck to an object is moved only by the browser that moves the
object. Changes from a room are applied as they come, so when one person moves a rectangle while
another sticks an arrow to it, and the arrow's change reaches the server second, the arrow points
at the old place on every board: stuck, but drawn away from the rectangle (#45). An undo of the
move leaves such an arrow behind in the same way. Connectors (#77) build on stuck ends, so this
has to hold first.

## What Changes

- Every browser puts each stuck end on the object it sticks to whenever its board changes: by
  its own change, by a change from the room, by an undo or a redo. Where a stuck end is follows
  from the board, so it is the same on every board whatever order the changes arrived in
  (ADR-6HRMMRE9).
- An end stuck to an object that is not there keeps its place and still names the object, so
  undoing the object's deletion sticks it again.
- No change to the server, the patches or the file format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: stuck ends stay on their object in a room, whatever order the changes arrive in,
  and follow an undone move.

## Impact

`web/src/engine/connectors.ts` (placing stuck ends), `web/src/engine/board.ts` (placing them
whenever the shared board changes), `web/src/engine/engine.ts`; tests in
`web/tests/connectors.test.ts`, shared cases in `testdata/rooms/changes/` and their browser
runner.
