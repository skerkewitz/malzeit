# Proposal

## Why

A colour that is already on the board, such as one in a pasted screenshot of a company's page, can only be had by
reading its value in another program (issue #264, step 2).

## What Changes

- The colour picker has a loupe. It shows the pixels of the board under the mouse enlarged with the colour's hex
  value, and a click takes that colour.
- It reads the board's own canvas. The browser's EyeDropper needs a secure context, which a room over plain HTTP
  is not, and Firefox and Safari lack it. The loupe therefore does not reach outside the board.
- Files, the room's messages and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: the loupe in the picker.

## Impact

- `web/src/ui/Loupe.svelte`, `ColorPicker.svelte` and `Popup.svelte`; `pixelsAt` in `web/src/engine/layers.ts`.
- `README.md`, `docs/ui-philosophy.md` and `docs/missing-features.md`.
