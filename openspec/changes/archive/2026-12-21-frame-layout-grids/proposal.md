# Proposal

## Why

Frames are where people sketch UI mockups, and a mockup is laid out on columns and rows, not on
squared paper. Today a frame has one square grid of 10, 20 or 40 units, or none. Figma's layout
grids are what people know from design tools: several grids per frame, columns and rows with
gutters and margins, each in its own colour. malzeit frames should work the same way.

## What Changes

- A frame holds a list of layout grids instead of a single square grid. The list can be empty.
- A layout grid is one of three kinds:
  - **Squares**: as today, 10, 20 or 40 units, counted from the frame's top left corner.
  - **Columns**: count, alignment (stretch, left, center, right), gutter, and margin (stretch)
    or width and offset (left, right) or width (center).
  - **Rows**: the same across the height, with top, center and bottom.
- Each grid has its own colour and opacity, and can be hidden. A hidden grid neither shows nor
  snaps.
- What is moved, resized or drawn in a frame snaps to the edges of its columns and rows when
  close to them. It still lies on the squares, as today. Objects nearby still win over the grid.
- Stretched columns and rows follow the frame when it is resized. The objects in the frame stay
  where they are, as today.
- The quick bar's frame grid menu becomes a Grids popover, like an image's Details. The
  inspector shows the same list of grids for one selected frame.
- The file format goes up one version. A frame from an older file opens with its square grid as
  the one grid in its list. **BREAKING** for older malzeit releases only: they cannot open the
  new files, as with every format change (ADR-6HRH9KN6).
- Out of scope: other square sizes, constraints that pin objects to columns, and saved grid
  styles or presets.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: "The grid of a frame" becomes "The grids of a frame", a list of layout grids with
  three kinds, colours, visibility and snapping to columns and rows. "Frames in files" keeps
  the list.
- `quick-bar`: a frame's quick bar holds Grids, which opens a popover with its grids.
- `inspector`: the inspector shows the grids of one selected frame.
- `board-files`: frames saved in an older format open with their square grid in the list.
- `board-export`: no grid of a frame shows in an exported image either.

Other specs, no change: layout (its grid points to the frame's grids, and `frames` has the
snapping to columns and rows), selection, eraser, connectors, move-and-resize, drawing-style,
clipboard (copies of a frame take its list along as any property), undo-history (a change of the
list is one change, as it is today), shared-board (the list is one property, so the last change
wins).

## Impact

- `web/src/engine/`: the frame object type and its check (`objects/frame.ts`, `types.ts`), the
  file format (`format.ts`, version 11 and the step up from 10), frame commands
  (`commands.ts`), snapping (`snap.ts`), drawing the grids, and the engine state the UI reads
  (`engine.ts`).
- `web/src/ui/`: the frame grid menu in `Bar.svelte` becomes a popover. A new list editor,
  `FrameGrids.svelte`, is used there and in the inspector's `FrameFields.svelte`.
- Tests: Vitest for the grid geometry, format and snapping; Playwright for the scenarios.
- Docs: `docs/ui-philosophy.md`, `docs/missing-features.md`, `docs/vision.md`.
- No change on the server: it does not look into objects.
