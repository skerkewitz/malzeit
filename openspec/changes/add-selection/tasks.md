# Tasks

## 1. Model

- [x] 1.1 Change `update` to a list of before and after pairs and add the `batch` operation; move the text and note tools to the list form; verify with Vitest tests that a batch applies in order and its inverse restores the board, and that the existing browser tests pass
- [x] 1.2 Add `bounds`, `outlinePoints`, enclosure in a box and in a lasso (even-odd), and `transform` for every object type; verify with Vitest tests per type, including widths kept and a text's size scaled

## 2. Selecting

- [x] 2.1 Keep the selection in the engine (state `selection: { count, onlyNotes }`, cleared on switching to a drawing tool, filtered after undo and redo, `selection()` in the `?test` hook) and draw it on the live layer (object frames, the selection frame with corner handles, end handles for a single line or arrow); verify with browser tests for the `selection` scenarios "The selection shows" and "Selection through undo"
- [x] 2.2 Add the Select tool (`V`) with click, Shift-click, box and Alt for the lasso, and the Lasso tool (`S`), with their toolbar buttons; verify with browser tests for the `selection` scenarios on clicking, Shift, box and lasso, and the `tool-selection` scenarios (ten tools, `V` and `S`)
- [x] 2.3 Handle Ctrl+A, Escape, Delete and Backspace; verify with browser tests for "Select all and clear" and "Delete the selection", and that the keys do nothing while a text is being written

## 3. Moving and resizing

- [x] 3.1 Move the selection by dragging, with the 3-pixel threshold, recorded as one step; verify with browser tests for "Move by dragging" and undo of a move
- [x] 3.2 Resize with the corner handles (anchor at the opposite corner, Shift and text keep proportions, no turning over), and move the ends of a single line or arrow (Shift in 45° steps); verify with browser tests for "Resize with the corner handles" and "Move the end of a line or arrow"

## 4. Restyling

- [x] 4.1 Apply a picked colour or width to the selection as one step, and show the note colours when only notes are selected; verify with browser tests for the `drawing-style` scenarios "Recolour a selection", "Thicker lines" and "Only notes selected"

## 5. Connectors

- [x] 5.1 Add bindings to lines and arrows and `followUps` (follow a changed target, drop the binding of a removed one), applied by the engine's `commit` and `record` in one batch with the tool's operation; verify with Vitest tests for a moved target, a resized target, a removed target and an unbound line
- [x] 5.2 Bind ends when drawing a line or arrow and when dragging an end handle, with the highlight of the target under the pointer; drop a binding when a line moves without its target; verify with browser tests for the `connectors` scenarios and the `undo-history` scenario "Undo moving a connected note"

## 6. Clipboard

- [ ] 6.1 Write and read the clipboard payload (plain text lines, HTML with the `data-malzeit` attribute, field checks, new ids, bindings kept inside the copy); verify with Vitest tests for a round trip, remapped ids and bindings, and a payload that fails the check
- [ ] 6.2 Handle `copy`, `cut` and `paste` on the document (placement at the pointer or the middle of the window, pasted objects selected with the Select tool active, plain text as a text object, text fields left alone); verify with browser tests for the `clipboard` scenarios, including pasting in a second tab

## 7. Double-click and documentation

- [ ] 7.1 Open a text or note on a double-click with the Select tool, with the field following the view and Select staying active; verify with a browser test for "Double-click to write"
- [ ] 7.2 Describe selecting, the lasso and Alt, moving, resizing, sticky arrows, deleting and the clipboard in `README.md`; verify the keys described match the browser tests

## 8. Trying it

- [ ] 8.1 The owner selects, moves, resizes, connects, copies and pastes with a real mouse, including Windows+V on Windows, and reports what feels wrong (handle size, grab reach, how ends stick); record the result in the pull request and, if values or the clipboard fallback change, in `design.md`

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
