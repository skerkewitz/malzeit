# Proposal

## Why

Moving something by a single unit takes a steady hand or a high zoom, and snapping can pull it elsewhere. The arrow keys do nothing on the
board (issue #405).

## What Changes

- The arrow keys move the selected objects by 1 canvas unit, with Shift by 10, without snapping.
- They move what a drag moves: groups, what a frame holds, stuck ends. Locked objects stay, and so does a connector alone with an end that sticks.
- Presses that follow each other are one change. Which frame the objects go into is decided when they end.
- While the keys move something, the line of keys names Shift.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `move-and-resize`: moving with the arrow keys, and when a run of presses ends.
- `undo-history`: a run of presses is one change.
- `key-hints`: Shift while the arrow keys move something.

`frames`, `connectors`, `arranging` and `shared-board` do not change: their rules for moving hold for the keys as well.

## Impact

`web/src/engine/keyboard.ts`, `web/src/engine/tools/select.ts`, `web/src/engine/engine.ts`; README, `docs/glossary.md`, `docs/missing-features.md`
and a new decision record. The file format and the messages of a room stay as they are.
Not part of it: other step sizes, and resizing with the keys.
