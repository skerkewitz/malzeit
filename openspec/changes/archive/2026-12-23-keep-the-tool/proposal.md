# Proposal

## Why

A tool stays active after use, so moving or changing what was just drawn takes a press of V first,
every time. Miro always goes back to Select, which is in the way of drawing five boxes in a row. Only
the user knows which of the two is wanted. Excalidraw has a lock in the toolbar for it.

## What Changes

- After one object, every tool but the pen and the eraser goes back to Select, with the new object selected.
- A lock at the start of the toolbar, key Q, keeps the tool active as today. It is off at first and
  the browser remembers it.
- The words for a new arrow are in the connector tool's row only while the lock is on. Otherwise the new
  arrow is selected and its quick bar has them.
- With the lock on, the frame tool stays active too; until now it always went back to Select.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tool-selection`: "Back to Select after use" and "Keep the tool" replace "The tool stays active".
- `connector-text`: the offer of words needs Keep the tool.
- `frames`, `drawing-style`: scenarios say which way the lock is.

## Impact

- `web/src/engine/engine.ts` and the tools, `Toolbar.svelte`, `ToolRow.svelte`.
- Files, rooms and the server do not change.
