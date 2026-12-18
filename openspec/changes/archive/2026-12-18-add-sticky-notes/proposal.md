# Proposal

## Why

In a call, ideas are collected as short notes: one thought per note, in a colour that groups
them. The board can draw and write now, but a text has no background and no fixed size, so a
row of ideas is hard to tell apart from the sketch around it. Sticky notes are part of the
first version (`docs/vision.md`) and need nothing that is not there yet.

## What Changes

- A note tool in the toolbar, on the key `N`. A click with it places a square note centred on
  the pointer and opens it for typing; a click on a note opens that note again.
- A note is a filled square of one fixed size. Its text is centred, wraps inside it, and gets
  smaller as it gets longer, so it always fits.
- Six light note colours, yellow first. While the note tool is active, the toolbar shows them
  in place of the line colours, and the widths are disabled. The line colour stays as it was.
- The eraser removes a note when the pointer touches it anywhere, not only at its edge.
- Adding a note and changing its text are steps that undo and redo.

Decided with the owner: notes cannot be moved or resized yet; that comes with the selection
change, for every object at once. An empty note stays on the board, because unlike an empty
text it is visible.

Out of scope: moving and resizing notes, notes of other sizes, formatting inside a note,
arrows that stick to notes, saving.

## Capabilities

### New Capabilities

- `sticky-notes`: placing notes, writing in them, how their text fits, their colours.

### Modified Capabilities

- `tool-selection`: the toolbar has an eighth tool, the note, with the key `N`.
- `drawing-style`: the six colours and the selected width apply to every tool but the note
  tool, which has colours of its own.
- `eraser`: a note is touched anywhere inside it.
- `undo-history`: adding a note and changing its text are changes that can be undone.

## Impact

- Engine (`web/src/engine/`): a `note` object type with drawing, hit testing and text fitting;
  a note tool that shares the editing field with the text tool; the note colour in the
  engine's state.
- UI (`web/src/ui/Toolbar.svelte`): the note button, the note colours in place of the line
  colours, the widths disabled while the note tool is active.
- No server change, no new dependency.
- `README.md` describes the note tool.
