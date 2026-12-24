# Proposal

## Why

malzeit has gained keys that change what a drag does: Shift, Ctrl, and for a polygon Enter, Backspace and Escape. Nothing
shows them at the moment they would help (issue #339). Ctrl, to place something freely, is one that people do not find by themselves.

## What Changes

- While something is drawn, moved, resized or turned, a line at the bottom centre names the keys that change it and says
  what each does then. A held key is highlighted. Without such a key there is no line.
- Cropping shows its keys in the same line. Until now it showed none.
- Key hints in the menu at the top left switches the line off; the browser remembers it. Cropping shows its keys in any case.
- The line of the mind map editor becomes the same component. While a node is dragged it says what Escape does.

No key is new or changes what it does.

## Capabilities

### New Capabilities

- `key-hints`: which keys show during which action.

### Modified Capabilities

- `page-layout`: where the line is, and the switch in the menu.

## Impact

- `web/src/engine/`: the tools give their hints, and the engine tells them; `web/src/ui/`: `KeyLine.svelte`, `App.svelte`,
  `MainMenu.svelte`, `MindmapEditor.svelte`, `switches.ts`, `keys.ts`.
- The file format, the server and the agent's tool do not change.
- `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md` and a new decision record.
