# Proposal

## Why

When a board is shown in a call, the toolbar and the inspector take room and distract, and a careless drag moves or draws
something (issue #88).

## What Changes

- Zen Mode hides every control and makes the board read-only for the person who switches it on. A button at the bottom left, beside the
  zoom, and the key `Z` switch it on; Escape, `Z` and a small faint button in the same place leave it.
- The left and the middle button pan, the wheel zooms, and Ctrl+click still opens links. Nothing else does anything to the board.
- What is open for writing or editing is ended first, as by a click beside it.
- The board, the file format, the messages of a room and the viewing page do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: Zen Mode, its button beside the zoom, and where the message about a lost connection shows in it.
- `key-hints`: no line of keys in Zen Mode.
- `formatted-text`: Ctrl+click opens a link in Zen Mode with any tool.

`presence` and `rooms` do not change: following, pointers and the row of people work as they do today.

## Impact

`web/src/ui/App.svelte`, a new component for the button, `web/src/ui/QuickBar.svelte`, and `setViewOnly` in `web/src/engine/engine.ts`.
README, `docs/ui-philosophy.md`, `docs/missing-features.md`, `docs/glossary.md` with its picture of the page, and a new decision record.
Not part of it: presenting frame by frame (issue #407), a laser pointer (issue #408), full screen.
