# Proposal

## Why

Markdown notes show `- [ ]` and `- [x]` as boxes (#82), but ticking one means opening the note and
editing its text (issue #153). In a call, a checklist is ticked off while people talk, often by
several of them at once, and a tick must not cost a colleague's change.

## What Changes

- Ctrl+click or Cmd+click on a box of a checklist in a Markdown note, with Select or Lasso, ticks or
  unticks it, as Ctrl+click opens a link. The selection stays. A plain click, a drag, a
  double-click and Shift+click do what they do on the rest of the note.
- Resting the pointer on a box shows a hand and a tooltip that says what the click does.
- A locked note is not ticked; a note in a group is.
- A tick changes one line and not the whole text: when a colleague changes the note's text at the
  same time, both changes are kept, and undo and redo change only that box.
- The file format, the room's messages and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sticky-notes`: ticking a box, and what the pointer shows on it.
- `shared-board`: a tick that meets another change of the same text.
- `undo-history`: a tick is one change, and undoing it leaves the rest of the text.

## Impact

- `web/src/engine/`: a module for ticks, the box under a point in the laid out text, the Select
  tool's hover and Ctrl+click, the board's history, and the listener for what the pointer rests on.
- `web/src/room/session.ts`: ticks on their way are put on a colleague's text that arrives.
- `web/src/ui/App.svelte`: the tooltip.
- Boxes in shapes and texts stay as they are. A new decision record holds the gesture and the rule
  for two people.
