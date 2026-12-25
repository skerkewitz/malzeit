# Proposal

## Why

A large shape with the shadow Raised or Sunken looks as if it had none, above all with a thick outline (issue #493). The shadow has the same size
on every object, it is thrown by the edge of the fill, and the outline is drawn over its darkest part.

## What Changes

- Every shadow starts at the edge of the outline: one outside at its outer edge, one inside at its inner edge. That holds for custom shadows too.
- Raised and Sunken get larger and darker with the object, from today's look, up to a shorter side of 100, to the largest at 300.
- Custom starts with the wide shadow the object shows at that moment.
- A shadow does not show through a see-through outline either.

The names in the file, the numbers of custom shadows and the format stay as they are. No new key.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `object-shadows`: what throws a shadow, how large Raised and Sunken are, what Custom starts with, see-through outlines, and scaling.
- `board-export`: no change. Exports show shadows as the board does, and the exported area holds them.

## Impact

- `web/src/engine/`: `shadow.ts`, `shadowPictures.ts`, `export.ts`, `drawnBox.ts` and `objects/`. The controls and the server do not change.
- Boards that have shadows look different where a shape is large or its outline is thick.
- The decision record ADR-6J5JK3YK, which replaces the one from issue #418, `docs/` and `agent/malzeit-room/SKILL.md`.
