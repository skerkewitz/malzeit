# Proposal

## Why

A box 44 high scaled to 50% shows its text tiny instead of half as large (issue #488). The space between the edge and the
text stays 8 units on each side, which leaves 6 of 22 for the text.

## What Changes

- The space between a shape's edge and its text is 8 units where the shorter side of the shape is at least 44, and in
  proportion to the shorter side below that, for every kind of shape.
- A small shape that is scaled has its text scaled by the same factor. One resized to the same box looks the same.
- Text in small shapes on existing boards gets somewhat larger. Shapes from 44 on look as before.

No new property, no new version of the file format, no new control or key.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-text`: "Space around the text of a small shape" is new.
- `move-and-resize`: "Limits while scaling" no longer calls the space fixed for shapes.

## Impact

- `textArea` in `web/src/engine/shapes.ts`; `agent/malzeit-room/drawn.py` and `advice.py`; the shared cases in
  `testdata/texts/`; one decision record.
- Notes, texts and the texts of connectors do not change.
