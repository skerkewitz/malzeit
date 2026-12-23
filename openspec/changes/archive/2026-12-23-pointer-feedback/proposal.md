# Proposal

## Why

The mouse pointer says "move" over every part of a selected arrow: its ends, its corners, the circle that adds
a corner, its line and the text on it. Which of them will move shows only after the drag (issue #266). In other
places it promises something that does not happen: a hand over a link that opens only with Ctrl, a text cursor
where a click adds a note. While trying the prototype, an arrow between the centres of two circles could not be
taken off them: its end handles were in the middle of the circles, and the rest of it offered a new corner.

## What Changes

- The pointer shows what a press or a drag would do at this place, with the keys that are held.
- The handle under the pointer shows larger and filled, and a faint circle shows where a drag of the line would
  add a corner.
- The handle of an end that sticks inside an object is where the connector is seen to end. A small dot marks where
  it sticks. A press on the head takes the end.
- A press on a connected arrow that is not selected only selects it. A second press reshapes it. Before, the same
  press did both, and a slip of the mouse bent the arrow.
- Over a link or a box in a text the hand shows only while Ctrl is held. The tooltip shows without it, as before.
- Files, the room's messages and the server do not change.

## Capabilities

### New Capabilities

- `pointer-feedback`: what the pointer and the handles show before and during a press.

### Modified Capabilities

- `move-and-resize`: where the handle of a stuck end is, and that only a selected connector is reshaped.
- `formatted-text`, `shape-text`: the hand over links and boxes.

## Impact

- `web/src/engine/tools/`: `select.ts`, where `pressAt` decides for both the pointer and the press, `handles.ts`,
  `writing.ts`, `note.ts` and the new `pointers.ts`; `engine.ts` and `keyboard.ts`, which tell the tools of the keys.
- `README.md` and `docs/ui-philosophy.md`.
