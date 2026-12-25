# Proposal

## Why

Polygons have straight sides only. The filled areas under envelope and filter curves, waves, drops and many simple icons need curved ones
(issue #419).

## What Changes

- Each corner of a polygon is sharp or smooth, sharp by default. The outline runs through a smooth corner as a curved connector runs through
  its control points, and the fill, clicks, connectors and the text follow it. There are no Bezier handles.
- Alt+click on a corner's handle switches it; a double-click goes on removing it. The handle of a sharp corner stays a diamond, that of a
  smooth one is a circle, and a tooltip says what the clicks do.
- While a polygon is drawn, Alt with the click sets a smooth corner.
- The inspector has Sharp and Smooth for all corners of the selected polygons.
- File format version 20: a polygon can have `smooth`, the places of its smooth corners. The coding agent's tool knows it.

Alt is a held key and has no command of its own. In `web/src/engine/keys.ts` it has one meaning on the board, the lasso, and that counts for a
press on an empty spot, not on a handle or while a polygon is drawn. Escape does what it does during any drag and drawing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-tools`: a smooth corner while drawing.
- `move-and-resize`: switching corners, corners added and removed, handles on a curve, the box, connectors.
- `selection`: how the handles look and what they say.
- `shape-text`: the text in a curved outline.
- `inspector`: Sharp and Smooth.
- `copy-style`: smooth corners are no style.
- `undo-history`: one change.
- `board-files`, `board-export`, `shared-board`, `room-agent`: smooth corners in a file, an export, a room and the tool.
- `keyboard-shortcuts`, `key-hints`: what Alt does.

No change in `eraser`, `drawing-style`, `quick-bar`, `clipboard`, `arranging`, `layout`, `frames`, `formatted-text` and `connectors`, whose rules hold
as they are for the outline a polygon has.

## Impact

- `web/src/engine/`: `polygon.ts`, `curve.ts`, `shapes.ts`, `connectors.ts`, the polygon being drawn, the handles and the Select tool.
- `web/src/ui/`: the row in the inspector and the tooltip.
- `agent/malzeit-room/`, `testdata/`, the documents, and a new decision record.
