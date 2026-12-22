# Proposal

## Why

The rounded box is a shape of its own with a fixed radius, a sixth of the shorter side and 24
units at most. Boxes of different sizes get different corners, and neither a pill nor a lightly
rounded button can be drawn, though mocks of screens need both. Miro started with a fixed radius
too and was asked for years to make it adjustable (issue #169).

## What Changes

- A rectangle gets a corner radius in canvas units: one value for all four corners, or four
  values, one per corner (top left, top right, bottom right, bottom left), as in Figma. Without
  one the corners are sharp.
- The radius stays the same when the rectangle is resized, so boxes of different sizes match.
  Where two corners do not fit on a side, all four are drawn smaller by the same factor, as CSS
  does; one large value gives a pill. The stored values stay.
- Rectangle and Rounded box in the shape chooser make the same kind of object: Rounded box is a
  rectangle that starts with a radius of 16. With a rectangle selected, Rounded box shows as
  chosen when it has a radius, else Rectangle. Picking either sets the radius (16 or none) and
  keeps the rest.
- The inspector shows the radius of selected rectangles: one number for all corners, "Mixed"
  when they differ, and a button that opens four fields, one per corner. It works on several
  rectangles at once and is undone as any change of style.
- The quick bar of selected rectangles offers None, Small, Large and Pill.
- The file format goes up to 13: a shape of kind `rect` may hold `radius`. The kind `roundrect`
  is gone: when an older board is read, from a file, the clipboard, the browser's storage or a
  room, a rounded box becomes a rectangle with the radius it was drawn with, so it looks the same.
  **BREAKING** for older malzeit releases only: they refuse the new files, as with every format
  change (ADR-6HRH9KN6).
- A shape's text keeps clear of large rounded corners.
- Out of scope: corner smoothing, handles on the canvas to drag a corner round, a radius for
  frames, images or other shapes, and Keep proportions with Square and Circle (issue #171).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-tools`: Rounded box is a rectangle with a radius; the radius itself, its limits and how
  it behaves when the rectangle is resized; the chooser with a selected rectangle.
- `inspector`: the corners of selected rectangles.
- `quick-bar`: None, Small, Large and Pill for selected rectangles.
- `board-files`: a file holds the radius; rounded boxes of older malzeit become rectangles with
  a radius.
- `board-export`: an SVG draws the rounded corners.
- `shape-text`: text stays inside large rounded corners.

Other specs, no change: drawing-style (the radius is no style for new objects; only picking
Rounded box gives new rectangles a radius, through the chosen shape), undo-history (a change of
radius is one change, as any change of style), clipboard, board-storage and shared-board (the
radius is a property of the shape, copied, kept and shared as any other; reading older boards is
said once in `board-files`), move-and-resize (a resize does not touch the radius, said in
`shape-tools`), selection, connectors (ends stick to the drawn outline as before).

## Impact

`web/src/engine/types.ts` (the radius, the kinds), `shapes.ts` (outline, text area, the chooser
entries), `objects/shape.ts` (check and migration), `style.ts` and `commands.ts` (reshaping and
the new radius change), `engine.ts` (`setRadius`), `format.ts` (version 13), `room/session.ts`
(a `set` of `roundrect` from an older browser), `ui/StyleControls.svelte`, `ui/styleChoice.ts`,
`ui/Bar.svelte`, `ui/Inspector.svelte`, `ui/icons.ts`; the fixtures of old versions (0.6.0 with a
rounded box), `docs/ui-philosophy.md`, `docs/missing-features.md`, `README.md`, and a decision
record that amends ADR-6HPC35GD.
