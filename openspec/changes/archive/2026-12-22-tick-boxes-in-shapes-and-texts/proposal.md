# Proposal

## Why

Shapes and text objects show Markdown since 0.8.0, so `- [ ]` is drawn as a box in them as in a
sticky note. Only a note's box can be ticked (issue #205), so the same box behaves differently
depending on what it is in.

## What Changes

- Ctrl+click or Cmd+click on a box in a shape or a text object with Markdown on ticks or unticks it,
  with Select or Lasso, as in a note. The hand and the tooltip are those of a note.
- A box counts wherever a link does: in centred and left-aligned text, and inside a shape without
  fill.
- A box in a locked object is not ticked; one in a group is.
- Undo, redo and two people ticking at once work as in notes. When a colleague deletes the whole
  text of a shape while a tick is on its way, the text stays deleted.
- The file format, the room's messages and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-text`: ticking a box in a shape.
- `text-tool`: ticking a box in a text object.
- `shared-board`: the rule for ticks that meet another change holds for every object with boxes.
- `undo-history`: the same for undoing a tick.

## Impact

- `web/src/engine/tools/select.ts`: one search finds links and boxes in every object that shows
  Markdown.
- `web/src/engine/ticks.ts`: a shape without a text while a tick is on its way.
- A new decision record amends ADR-6HX080GS. Mermaid diagrams stay as they are.
