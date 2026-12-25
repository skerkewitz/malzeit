# Proposal

## Why

The eraser removes everything under the pointer. A click on a highlighter stroke over a filled box takes the stroke and the
box, where only the stroke was meant (issue #497).

## What Changes

- The eraser takes only the topmost object it can erase at a place, by the drawing order. What it passes over it still passes over, and
  takes the next object below.
- Only what a click would remove shows faint.
- A drag goes by the board as it was at the press: at each place it takes what was on top there then, and nothing more if that is
  already erased. A wipe across strokes side by side still removes them all.
- In a room, what others delete, add, move away or lock during the drag is left alone.

Not part of this: other tools, and the look of the eraser.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `eraser`: what a click and a drag take, what shows faint, and changes of others during a drag.

## Impact

- `web/src/engine/tools/eraser.ts` and its tests.
- Documents: `README.md`, a decision record (ADR-6J5DN9X4).
- The server, the file format and the agent's tool do not change.
