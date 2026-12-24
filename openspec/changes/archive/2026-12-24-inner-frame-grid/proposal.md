# Proposal

## Why

A frame in a frame snaps to the board's grid, which the outer frame hides (issue #357). When the outer frame is off that
grid, the inner one cannot be lined up with the lines around it, and with the board's grid off it does not snap at all.
The spec asks for this; the sentence is older than frames in frames.

## What Changes

- A frame that is drawn, moved or resized in another frame snaps to that frame's squares, columns and rows. In no frame,
  it snaps to the board's grid as before.
- A new frame in another one gets the squares that show there, or no grid if none do.

Boards that exist do not change: a frame moves only when somebody drags it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: "Frames snap to the grid around them" is new; "The grids of a frame" changes.

## Impact

`web/src/engine/`: the lookup of the grid at a point, and the tools that draw, move and resize frames. The file format,
the server and the agent's tool do not change.
