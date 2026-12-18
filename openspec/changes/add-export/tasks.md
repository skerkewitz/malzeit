# Tasks

## 1. Rendering

- [ ] 1.1 Add `export.ts` to the engine with `EXPORT_MARGIN`, `exportArea` and `toSvg` (paths from `curveSegments`, dots, lines, arrows with heads, rectangles, ellipses, texts one `text` per line at the measured ascent, notes with the shared drop shadow, centred lines from `noteLayout` and a clip path, white or no background, XML escaping, two decimals); verify with Vitest tests in Node with a fixed `measure` and `ascent`: the area of a 200 by 100 rectangle is 248 by 148, each object type's element and attributes, text escaping, spaces kept, a note's lines inside its clip, and no background rect when transparent
- [ ] 1.2 Add `drawPng` (scale 2, at most 8192 pixels on the longer side, white fill unless transparent, `drawObject` per object) and the engine method `exportImage(format, background)` (finishes writing, selection or all in drawing order, null for none, Blob of `image/png` or `image/svg+xml`); verify with the engine boundary test still passing and with the browser tests of group 2

## 2. Dialog and downloads

- [ ] 2.1 Change `download()` in `files.ts` to take a Blob and keep saving on its octet-stream Blob; verify that the `board-files` browser tests still pass
- [ ] 2.2 Add `ExportDialog.svelte` (what is exported, background radio buttons, Cancel, Copy image, Download SVG, Download PNG), the Export button after Save in the toolbar, Ctrl+Shift+E in `App.svelte` (nothing during a drag or with a dialog open), the background kept for the page visit, the image file names, and the message for an empty board; verify with browser tests for "Open with the key", "Export while writing", "Cancel", "Selection only", "Nothing selected", "Empty board", "A single rectangle", "Transparent", "White", "The choice stays", "Size", "A very large board", "Text stays text", "Shapes", "Opened board", "New board" (fixed clock), "No undo step" and "Unsaved stays unsaved", reading the downloaded PNG's size and pixels in the page and the SVG as text
- [ ] 2.3 Make the engine ignore key, copy, cut and paste events whose target is inside a `<dialog>`; verify with the browser test "Keys in the dialog", and one that Delete in the Replace dialog leaves the selected objects on the board
- [ ] 2.4 Describe exporting in `README.md` (the key, the button, selection or whole board, background, PNG and SVG, Copy image only on `localhost`); verify that the names and keys it gives match the browser tests

## 3. Clipboard

- [ ] 3.1 Add Copy image through `navigator.clipboard.write` with a `ClipboardItem` holding the PNG promise, shown only when the page is a secure context with `ClipboardItem` and `navigator.clipboard.write`, with the messages for success and refusal; verify with browser tests for "Copy" (clipboard permissions granted in Chromium, the image read back and its size checked) and "No clipboard access" (an init script that removes `ClipboardItem`), and one for a refused write (an init script that makes `write` reject)

## 4. Trying it

- [ ] 4.1 The owner exports a selection and a whole board as PNG and SVG, opens the SVG in another program, and pastes a copied image into a Teams chat; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
