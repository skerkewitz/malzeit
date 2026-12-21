# Proposal

## Why

A sketch of more than a few objects needs arranging: moving a box with its label and icon as one,
keeping a pasted screenshot still while drawing on it, and putting a shape behind what was drawn
before it. Miro, FigJam and Excalidraw have all three (issues #70 and #78, step 2 of the second
version).

## What Changes

- Objects can be grouped, and groups can hold groups. A click picks the outermost group, a
  double-click goes one group further in.
- Objects can be locked against every change, and unlocked by a click and Unlock.
- Objects can be brought to the front or sent to the back, all the way or past the next object that
  overlaps them.
- All of it is in the quick bar's More menu, each with a key.
- **BREAKING** for older versions: boards are written in format version 8.

## Capabilities

### New Capabilities

- `arranging`: groups, the drawing order and locks.

### Modified Capabilities

- `selection`: how groups and locked objects are picked and shown.
- `quick-bar`: the new items of More, and the bar of locked objects.
- `inspector`: what it shows for locked objects.
- `clipboard`: copies keep their groups and are not locked.
- `eraser`: passes over locked objects.
- `board-files`: files hold groups, locks and the drawing order.
- `undo-history`: each command is one change.
- `shared-board`: how arranging meets other changes.

`connectors`, `move-and-resize`, `drawing-style` and `board-export`: no change.

## Impact

`web/src/engine/`: `groups.ts`, `order.ts` and `arrange.ts` are new; `board.ts`, `patch.ts`,
`format.ts`, `clipboard.ts`, `tools/` and `engine.ts` follow. `web/src/ui/`: the More menu, the bar
and the inspector. The server does not change.
