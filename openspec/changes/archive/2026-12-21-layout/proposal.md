# Proposal

## Why

Boxes in a sketch end up a few pixels off, and lining them up by hand is slow with a mouse. Every
comparable tool aligns, distributes and snaps (issue #79, step 3 of the second version).

## What Changes

- Selected objects and groups can be aligned in six ways and distributed in two, by key, from the
  quick bar and from the inspector.
- What is moved, resized or drawn snaps to the edges and middles of the objects in view, with lines
  that show what is in line. Ctrl places freely, and a switch turns it off.
- A grid to snap to, off until switched on.

## Capabilities

### New Capabilities

- `layout`: align, distribute, snapping and the grid.

### Modified Capabilities

- `quick-bar`: the Align menu.
- `inspector`: the Align buttons.
- `page-layout`: the switches at the bottom left.
- `canvas-navigation`: the background with the grid on.
- `move-and-resize`: drags snap.
- `undo-history`: each command is one change.
- `board-export`: the grid is left out.

`selection`, `eraser`, `connectors`, `drawing-style`, `clipboard`, `shared-board` and `board-files`:
no change.

## Impact

`web/src/engine/`: `align.ts` and `snap.ts` are new; the select, shape and note tools and
`engine.ts` follow. `web/src/ui/`: the bar, the inspector and the bottom left. Neither the server nor
the file format changes.
