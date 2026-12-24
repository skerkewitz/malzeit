# Proposal

## Why

Fields end typing in different ways. In some fields of the inspector a press on the board loses what was typed (issue #366): the
line width, the corner radius, a frame's name and the numbers of its grids. Enter gives the keys back to the board in some fields and
keeps them in others, and Escape does nothing in the inspector, while it throws away the name of a node in a mind
map (issue #393). Nobody can form a habit on that.

## What Changes

- What is typed into a field of the inspector goes to the object it was typed for, whatever is pressed next.
- Enter leaves every field of one line in the inspector, and the keys go to the board again.
- Escape leaves every field of the inspector. A text is kept. A number is dropped, and the old one shows again. The selection stays.
- **BREAKING**: Escape while the name of a node in a mind map is written keeps the name. Only an empty name is taken back.
- Dialogs, menus and the colour picker stay as they are. The file format does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: "Typing in the inspector's fields" and "Leave a field of the inspector" are new.
- `mindmap-editor`: "Name a node" keeps the name at Escape.
- `undo-history`: "Mind map edits in the history" has a new node taken back by an empty name.
- `page-layout`: "Keys shown while a mind map is edited" no longer names a key that takes a name back.

## Impact

- `web/src/ui/`: a new `typedField.ts`, used by every field of the inspector, and `MindmapEditor.svelte`.
- `README.md`, `docs/ui-philosophy.md`, and a new decision record.
