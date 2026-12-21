# Tasks

## 1. The model and the file format

- [x] 1.1 Add `web/src/engine/layoutGrid.ts` with the `LayoutGrid` types, `newGrid()` and `withKind()` (design: "A frame holds `grids`"); verify with a Vitest test of the first values of each kind and that a change of kind keeps the colour
- [x] 1.2 Replace `FrameObject.grid` with `grids` in `types.ts` and make the check in `objects/frame.ts` take the list, refusing more than 20 grids, unknown kinds or colours and values out of range; verify with cases in `web/tests/frames.test.ts`
- [x] 1.3 Raise `FORMAT_VERSION` to 11 in `format.ts`, with the step up from 10 that turns `grid: n` into one grid of squares, black at 10%; verify in `web/tests/format.test.ts` that a version 10 frame with and without a grid opens as the spec says, and that a saved board holds `grids`
- [x] 1.4 Make `reframe` in `commands.ts` take `grids` in place of `grid`, and new frames from `tools/shape.ts` get one grid of squares of the board's size when its grid is on; verify with Vitest that one `setFrame` is one undoable op
- [x] 1.5 Browser tests for "An old frame with a grid" (board-files), "Save and open grids", "A new frame takes the board's grid" and "Undo a new grid"; update the existing tests in `web/e2e/frames.spec.ts` and `frames-room.spec.ts` that set `grid`, and extend the `window.malzeit` hook if a test needs to read a frame's grids; verify with `npx playwright test e2e/frames.spec.ts`

## 2. The bands of columns and rows

- [x] 2.1 Add `bands()` to `layoutGrid.ts` for stretch, start, center and end, cut to the frame; verify with a Vitest test per scenario of "Columns", "Rows", "Columns and rows that do not fit" and "Grids follow the frame", with the numbers from the spec

## 3. Drawing

- [x] 3.1 Draw the visible grids of each frame in list order, clipped to the frame: squares with `drawGrid`, given a colour and opacity (the board's grid keeps its grey), and columns and rows as filled bands; verify with browser tests for "Red columns", "Too many columns", "Two frames, two grids" and "Grids in a room", reading pixels with `Board.ink`
- [x] 3.2 Make sure export leaves out the frame's grids; verify with a browser test for "Export a frame with columns" in `web/e2e/export.spec.ts`

## 4. Snapping

- [x] 4.1 Change `SnapTargets.grid` to return the finest visible squares and the band edges of the frame at a point, and give `snapBox` and `snapCorner` the order objects, then band edges within reach, then squares (design: "Snapping"); verify with cases in `web/tests/snap.test.ts` for a left edge, a right edge, a corner, columns over squares, a hidden grid and a stretched grid with no room
- [x] 4.2 Browser tests for "Move onto a column", "The right edge", "Draw on the columns", "Columns over squares", "Squares of two sizes", "Hide the columns", "Show them again", "No grid in a frame" and "No room"; verify with `npx playwright test e2e/frames.spec.ts`

## 5. The editor: Grids popover and inspector

- [x] 5.1 Make `EngineState.frame` carry `grids`, and add `web/src/ui/FrameGrids.svelte`: the list with kind, eye, colour swatches, opacity, remove, the kind's fields by alignment, and Add grid (hidden at 20); a number applies on Enter or blur; verify with `npm run check` and knip passing
- [x] 5.2 Replace the frame grid menu in `Bar.svelte` with Grids, opening a popover built like Details (position, grip, pin), and drop what is no longer used in `gridSizes.ts`; verify with browser tests for "A frame", "Open the grids", "The values of columns", "Columns on the left", "Add a grid", "Columns become rows" and "Remove a grid" in `web/e2e/quick-bar.spec.ts` and `frames.spec.ts`
- [x] 5.3 Put `FrameGrids` into `FrameFields.svelte` under the name in place of the `<select>`; verify with browser tests for "A frame selected" and "Change in the inspector" in `web/e2e/inspector.spec.ts`
- [x] 5.4 Update `docs/ui-philosophy.md` ("A frame has its grid on its own bar" becomes the Grids popover beside Details); verify by reading it against the built quick bar

## 6. Documentation and the whole check

- [x] 6.1 Update `docs/missing-features.md` (frames row: layout grids of squares, columns and rows) and `docs/vision.md` (Frames line); verify that no other document still says a frame has one grid of 10, 20 or 40 (`grep -rn "grid" docs README.md web/CLAUDE.md`)
- [x] 6.2 Run `python3 dev/check_scenarios.py` and `python3 dev/verify.py`; verify that both pass and that the only warning is the change not yet archived
- [x] 6.3 Measure the time to draw a board of 60 frames with squares, 12 columns and 8 rows each against the same frames without grids, panning at 10% with all of them in view; note the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request as the code.
- Open the pull request into `develop` with reviewer `skerkewitz`, through `~/bin/gh-as-bot`.
