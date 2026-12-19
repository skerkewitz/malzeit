# Tasks

## 1. The shape model

- [ ] 1.1 Replace `BoxObject` with `ShapeObject` (`type: "shape"`, kind, optional fill, outline, text, textSize, fit) in `web/src/engine/types.ts` and make every `rect`/`ellipse` case in the engine and UI use it, with rectangles and ellipses drawn, hit, moved, resized and stuck to as before; verify `npm run check` and the existing `npm test` and `npm run e2e` pass unchanged
- [ ] 1.2 Read old `rect` and `ellipse` objects as shapes of that kind in `readBoard`, and normalise room ops the same way before they reach the board; verify with tests in `format.test.ts` and `board.test.ts` that a 0.1.0 file, a 0.2.0 file with images and an incoming `rect` op all give `shape` objects
- [ ] 1.3 Write files and clipboard data in the oldest version that holds the board (1, 2, or the new 3), turning plain rectangles and ellipses back into `rect`/`ellipse` for 1 and 2; verify with `format.test.ts` and `clipboard.test.ts` cases for each version and a round trip of every property
- [ ] 1.4 Make `recognize.ts` and `tidy.ts` produce `shape` objects of kind `rect`/`ellipse` without fill, solid, without text, also while a fill is chosen; verify `recognize.test.ts` and `tidy.test.ts`
- [ ] 1.5 Write the decision record with `python3 dev/new_adr.py` for the shape type with a kind and saving in the oldest format that holds the board, amending ADR-6HK9Y5RS in the table of `docs/ADR.md`; verify `python3 dev/check_adr.py`

## 2. Six kinds, fill and outline style

- [ ] 2.1 Add `web/src/engine/shapes.ts` with the outline, canvas path, SVG path and text area of each kind as the design's table gives them; verify with a new `shapes.test.ts` (diamond corners at the side middles, ellipse text area, cloud the same for the same box, every outline inside its box)
- [ ] 2.2 Draw every kind with fill, then outline (solid, dashed, dotted scaled with the width), in `render.ts`, also in the preview while dragging; verify by drawing each kind filled and dashed in the dev build and with an e2e case in `shapes.spec.ts` that reads pixels inside a filled diamond
- [ ] 2.3 Hit test from the outline polygon in `hit.ts`: inside and near the outline for filled shapes, near the outline only for unfilled ones; use the same polygon for connectors, box and lasso selection; verify `hit.test.ts` and `connectors.test.ts` cases for a filled and an unfilled diamond and a cylinder, and the eraser and selection e2e scenarios of the delta specs
- [ ] 2.4 Make the shape tool draw the chosen kind with Shift giving a square box for every kind, and add `reshaped`, `refilled` and `reoutlined` to `style.ts`, applied to the selection as one undo step with stuck ends kept; verify `style.test.ts` and e2e cases for the scenarios of "Change a shape's kind" and "Style applies to the selection"
- [ ] 2.5 Export every kind with fill, outline style and colour to SVG and PNG in `export.ts`; verify `export.test.ts` for a filled dashed diamond and a cylinder, and the SVG scenarios of `board-export`

## 3. Text in shapes

- [ ] 3.1 Move `wrapText` and `fitNote` into `web/src/engine/textLayout.ts` as `layoutText(text, area, size, fit, measure)`, with notes using it at size 32 and shrink; verify `note.test.ts` passes unchanged and new `textLayout.test.ts` cases cover shrink, grow (height needed) and overflow
- [ ] 3.2 Draw shape text centred in the kind's text area, in the outline colour over the fill, at the shape's text size and fit; verify with e2e cases for "Centred", "Inside a diamond" and the three fit scenarios of `shape-text`
- [ ] 3.3 Open a shape for writing by double-click (inside it, filled or not) or Enter on one selected shape, through `tools/field.ts`, writing text and, for a growing shape, its new height as one patch and one undo step, keeping keys in the field and dropping text of only spaces; verify e2e cases for every scenario of "Write in a shape", "Keys go to the shape's text while writing" and "Empty text is not kept"
- [ ] 3.4 Hold a growing shape at the height its text needs on resize, on a kind change and on a width change, without recomputing heights that arrive from others; verify `transform.test.ts` and an e2e case for "Grow keeps the text inside", and a room e2e case where both people see the same height
- [ ] 3.5 Export shape text as SVG text in the same lines and size and in PNGs, and put shape texts on the clipboard as plain text lines; verify `export.test.ts`, `clipboard.test.ts` and the `clipboard` scenario "Copy labelled shapes into a chat"

## 4. Controls

- [ ] 4.1 Replace the rectangle and ellipse buttons in `Toolbar.svelte` with the shape button showing the chosen kind, its arrow opening the six kinds, `R` keeping the chosen kind and `O` choosing the ellipse; verify the `tool-selection` and "Choose the shape" scenarios in `tools.spec.ts` and `shapes.spec.ts`
- [ ] 4.2 Extend `styleChoice.ts` and `StyleControls.svelte` with kind, fill, outline style, text size and text fit for selected shapes, and kind, fill and outline style for the shape tool; verify `styleChoice.test.ts` and the `inspector` scenarios in `inspector.spec.ts`
- [ ] 4.3 Add the kind and fill buttons with their popovers to the quick bar when only shapes are selected; verify the `quick-bar` scenarios in `quick-bar.spec.ts`, also through a pinned bar
- [ ] 4.4 Update `docs/ui-philosophy.md` for the shape button and its chooser and the kind and fill in the quick bar; verify it names where each new control sits

## 5. Documents and integration

- [ ] 5.1 Update `README.md` (state), `docs/missing-features.md` (shapes built) and `docs/vision.md` (second version progress); verify each mentions the six kinds, fills, outline styles and shape text
- [ ] 5.2 Run the full verification: `python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, `python3 -m unittest discover -s server/tests -t server`, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`; verify all pass
- [ ] 5.3 Open a 0.2.0 build next to this one: a plain board saved here opens there, a board with a diamond is refused as newer, and a 0.2.0 file with rectangles and an image opens here; verify by doing it
- [ ] 5.4 The owner draws with the new shapes in the browser, with a mouse, also in a room with two browsers, and says whether the kinds, fills, dashes and text feel right; adjust and record what changed in the specs before archiving

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request, and update the Purpose of `openspec/specs/shape-tools/spec.md` and `openspec/specs/connectors/spec.md`, which still name only rectangles and ellipses.
- Open the pull request into `develop` with the change, the documents brought in step and the new record.
