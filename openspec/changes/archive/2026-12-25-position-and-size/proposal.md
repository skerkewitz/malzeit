# Proposal

## Why

The inspector does not say where a selected object is or how large it is. Two boxes cannot be given the same size by
number, and nothing can be put at an exact place. Keep proportions is a checkbox with a long label, away from any
width or height (issue #406).

## What Changes

- Four fields at the top of the inspector's settings, X, Y, W and H, show the position and size of the selection, follow it
  while somebody drags it, and take typed values.
- X and Y of what is in a frame count from the frame's top left corner, else from the board's origin.
- A lock beside W and H takes the place of the Keep proportions checkbox. The group Size is gone.
- The file format, the messages of a room and the coding agent's tool do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: the position fields, the size fields and the proportions lock are new; "Keep proportions in the inspector",
  "Groups in the inspector" and "Locked objects in the inspector" change with them.

## Impact

- `web/src/engine/place.ts` (new), `web/src/engine/dragged.ts` (what a drag makes of the objects, taken out of `tools/select.ts`),
  `layers.ts`, `engine.ts`.
- `web/src/ui/PlaceFields.svelte` (new), `Inspector.svelte`, `StyleControls.svelte`, `StyleGroups.svelte`.
- `README.md`, `docs/ui-philosophy.md`, `docs/glossary.md` with its picture `page.png`, and a new decision record.
