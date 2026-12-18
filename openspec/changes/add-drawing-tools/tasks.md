# Tasks

## 1. Board model and history

- [x] 1.1 Add the `BoardObject` union and the `Op` type, and `applyOp` / `invertOp` over an ordered list; verify with Vitest tests for add, remove (index kept), update, and that applying an op and its inverse gives the original list
- [x] 1.2 Add the history (undo and redo stacks, `canUndo`, `canRedo`, new op clears redo); verify with Vitest tests for undo, redo, redo cleared after a new op, and an eraser batch undone in one step

## 2. Engine structure and browser tests

- [x] 2.1 Move the board into the engine as `BoardObject[]` with the history, draw each object type through one `drawObject` function, and move the draw gesture into a pen tool behind the `Tool` interface; verify the existing Vitest tests and the first slice's behaviour still pass
- [x] 2.2 Add `style.ts` with the six colours and three widths, and `setTool`, `setColor`, `setWidth`, `undo`, `redo` and `onStateChange` on the `Engine` interface; the pen draws in the selected colour and width; verify with a Vitest test of the style values and the defaults (black, medium)
- [x] 2.3 Handle the tool keys and the undo and redo keys (Ctrl and Meta) in the engine's `keydown`, ignored in text fields, with modifiers other than the undo combinations, and during a drag; verify with browser tests in 2.5
- [x] 2.4 Remove the width slider from the tuning panel and ignore a stored `width` when loading pen settings; verify with a Vitest test of `loadPenSettings` and by opening `?tune`
- [x] 2.5 Add `@playwright/test` to `web/` with `npm run e2e`, which builds nothing itself and starts the Python server on the existing build; a `?test` hook exposing the board's objects; port the first slice's checks of `canvas-navigation` and `freehand-drawing`, plus pen colour and width and undo/redo of a stroke; verify `npm run e2e` passes in Chromium
- [ ] 2.6 Add an `e2e` job to CI (build, install Chromium, `npm run e2e`) and the command to the verify list in `CLAUDE.md` and to `README.md`; verify the job passes on the pull request

## 3. Shapes

- [x] 3.1 Add `constrainLine` and `constrainBox` and the arrow head geometry; verify with Vitest tests for snapping to 45° (200 right and 15 down is horizontal), squares keeping the drag direction, and head lines at 30° with length `8 + 3 * width`
- [x] 3.2 Add the shape tool for line, rectangle, ellipse and arrow, with preview, Shift handling (also when Shift changes without a move), normalised rectangles and ellipses, and nothing added below 3 screen pixels; verify with browser tests for the `shape-tools` scenarios and for the tool staying active

## 4. Eraser

- [x] 4.1 Add hit testing for every object type with the tolerance `width / 2 + 6 / zoom`, text boxes through a measuring function; verify with Vitest tests per type, including a point inside a rectangle away from its outline not hitting
- [x] 4.2 Add the eraser tool (stepped segments between pointer positions, removals shown at once and committed as one op on release or cancel) and its circle cursor; verify with browser tests for the `eraser` scenarios and for undoing a drag that removed several objects

## 5. Text

- [x] 5.1 Add text drawing (font, top baseline, line height `1.25 * size`, one line per `fillText`) and text measuring; verify with a Vitest test of line splitting and a browser test that a two-line text shows on two lines
- [x] 5.2 Add the text tool with the editing field: open on click, edit on click on a text, finish on Escape or a click outside without opening a new one, empty text not kept or removed, the field following pan and zoom, wheel zoom over the field, the edited object hidden in the scene while open; verify with browser tests for the `text-tool` scenarios and for undo of add, change and removal

## 6. Toolbar

- [x] 6.1 Add the Svelte toolbar (seven tools with inline SVG icons and titles with keys, six colours, three widths, undo and redo buttons disabled when not possible), rendering from `onStateChange`; verify with browser tests for the `tool-selection` and `drawing-style` scenarios, that clicks on the toolbar draw nothing, and that the build still loads nothing from other hosts
- [x] 6.2 Describe the tools, keys, colours, widths and undo in `README.md`; verify the described keys match the browser tests

## 7. Trying it

- [ ] 7.1 The owner draws a small diagram with every tool using a real mouse and reports what feels wrong; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
