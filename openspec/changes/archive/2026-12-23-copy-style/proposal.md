# Proposal

## Why

Making one object look like another during a call takes several clicks per object (issue #263).

## What Changes

- Copy style (Ctrl+Shift+C) takes the look of the selected object: colours, width, line style, heads, route,
  fill, corners and text size.
- Paste style (Ctrl+Shift+V) gives the selected objects each attribute they have themselves, as one change.
- Paste parts of style… (Ctrl+Shift+Alt+V) first lists what would change, with the old and the new value, so
  that parts can be left out.
- All three stand in the quick bar's More menu.
- Files, the room's messages and the server do not change.

## Capabilities

### New Capabilities

- `copy-style`: what a style holds, copying, pasting, and choosing what to paste.

### Modified Capabilities

- `quick-bar`: the items in More, and where the list opens.

`clipboard` and `undo-history` do not change: the clipboard is not used, and a paste is one change like any
other change of style.

## Impact

- `web/src/engine/copiedStyle.ts`, the engine's API, `web/src/ui/` (More, keys, the list).
- `README.md`, `docs/ui-philosophy.md`, and a new decision record, ADR-6HYAVKDV.
- `openspec/config.yaml`: `copy-style` joins the specs that hold a rule for every object type.
