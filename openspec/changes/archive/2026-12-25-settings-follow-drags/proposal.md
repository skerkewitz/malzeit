# Proposal

## Why

While an end of an arc is dragged on the board, the inspector keeps showing the angle from before the drag, so hitting a certain
angle is trial and error (issue #495). X, Y, W and H follow a drag, but no other number in the inspector does.

## What Changes

- Every setting in the inspector that a drag on the board changes follows it, also while somebody else in the room drags: the
  start and end of an arc, the angle, centre and reach of a gradient, the text width and size, and, while an object is
  scaled with Alt, its line width, corner radius and shadow and the numbers of a frame's grids.
- A field for a number in which somebody types keeps what was typed.

No new key and no new control.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: "Settings follow a drag" is new.

## Impact

- The inspector and its number fields in `web/src/ui/`, and one read-only function of the engine.
- The format, the server and the agent's tool do not change. That the board shows a number while it is typed is issue #496.
