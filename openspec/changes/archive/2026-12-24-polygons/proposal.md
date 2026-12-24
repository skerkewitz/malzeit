# Proposal

## Why

Shapes come from a fixed list. An arrow-like banner, an L-shaped room or a region around some boxes can only be drawn
with single lines, which hold no fill and no text and fall apart when they are moved (issue #324).

## What Changes

- Polygon is a new entry under "More shapes". Each click sets a corner; a click on the first corner, a double-click or
  Enter closes the polygon. Backspace takes back the last corner, Escape gives the drawing up.
- A selected polygon has a handle on each corner and a small one in the middle of each side, which work as a
  connector's control points do. The box fits itself to the corners.
- A polygon is a shape like any other: fill, outline, text, resizing, connectors, copy style, exports and rooms.
  Its text goes into the largest rectangle between its sides.
- A selected shape can be turned into a polygon, which starts with the corners it had.
- A coding agent in a room can read and draw polygons.

Not part of this: curved sides, recognising a drawn polygon, and joining or cutting shapes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-tools`: drawing a polygon, giving it up, and turning a shape into one; the chooser has it.
- `move-and-resize`: moving, adding and removing corners, and what connectors at the polygon do then.
- `selection`: the handles of a selected polygon.
- `shape-text`: where the text of a polygon goes.
- `undo-history`: what counts as one change.
- `connect-from-dots`: a polygon at the end of an arrow.
- `shapes-to-mermaid`: a polygon becomes a rectangle.
- `board-files`, `board-export`, `shared-board`, `room-agent`: polygons there.

## Impact

- `web/src/engine/`: `polygon.ts` and `tools/polygonDraft.ts` are new; shapes, style, handles, the Select and the
  shape tool, the keys and the format change.
- `agent/malzeit-room/` and the cases in `testdata/objects/`.
- The file format becomes 19. Older boards open unchanged. The server does not change.
- ADR-6J0Z795P is new.
