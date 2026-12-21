# Proposal

## Why

A large board needs areas with a name: one for each topic of a call, screen or draft. Every comparable
tool has frames, and presenting a board will build on them (issue #80, step 4 of the second version).

## What Changes

- A frame tool, F: a drag draws a named area that takes in what lies in it. What is put down in a
  frame belongs to it, and goes along when the frame is moved, copied, exported or deleted.
- Remove frame takes only the frame away.
- Each frame has a grid of its own, or none, the same for everybody.

## Capabilities

### New Capabilities

- `frames`: drawing, filling, moving, naming and removing frames, and their grid.

### Modified Capabilities

- `tool-selection`: the frame tool and its key.
- `selection`: Enter and a double-click open a frame's name.
- `quick-bar`: Rename and Remove frame in the More menu.
- `eraser`: frames are not erased.
- `arranging`: a locked object goes along with its frame.
- `layout`: the board's grid ends at a frame.
- `board-export`: a selected frame is exported with what it holds.

## Impact

`web/src/engine/`: `frames.ts`, `objects/frame.ts` and `tools/frameName.ts` are new; the shape and
select tools, snapping, the drawing order and the commands follow. `web/src/ui/`: the toolbar, the bar
and the inspector. The file format goes to version 10; the server does not change.
