# Proposal

## Why

A photo or a scan that lies on its side cannot be put upright, and nothing on the board can lie at an angle (issue #162).

## What Changes

- Rotate right (Shift+R) and Rotate left (Shift+L) in the quick bar's More menu turn the selection by 90° about its middle.
  Both keys work on the board. `web/src/engine/keys.ts` has no other command for them there; until now R and L with
  Shift picked the shape and line tools, as without Shift.
- A round handle above the selection rotates it freely, with Shift in steps of 15°.
- The inspector shows the angle of a single image, and takes one.
- Images can be rotated, and pen strokes and connectors selected together with one. Texts and shapes follow (issue #279); notes, diagrams and frames stay upright.
- File format version 20: an image can have an `angle`. The coding agent's tool knows it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `move-and-resize`: rotating by the handle and by 90°, what can be rotated, resizing at an angle.
- `images`: modes and cropping of a rotated image.
- `selection`: how something at an angle shows, and is hit and enclosed.
- `quick-bar`: the two items in More, and the room for the handle.
- `inspector`: the angle, and position and size at an angle.
- `connectors`: ends at something rotated.
- `key-hints`: Shift while rotating.
- `frames`, `layout`, `eraser`: no change; their rules hold for the box around the object and its outline.
- `board-files`, `board-export`, `room-agent`: the angle in a file, an export and the tool.

## Impact

- `web/src/engine/turn.ts`, `rotate.ts` and `objects/turnable.ts` (new); painters, connectors, handles, the Select tool, cropping, place.
- `web/src/ui/Bar.svelte`, `PlaceFields.svelte`, `icons.ts`.
- `agent/malzeit-room/`, `testdata/`, the documents, and a new decision record (ADR-6J3VPXSA).
