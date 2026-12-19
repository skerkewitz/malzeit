# Tasks

## 1. Diagrams on the board

- [ ] 1.1 Add `mermaid` 13.0.0 to `web/package.json`, pinned exactly; verify that `npm run build` puts the diagram types into chunks of their own, that the entry chunk grows by less than 50 KB, and that the build-output test still passes
- [ ] 1.2 Add the `mermaid` object type to `types.ts` and the format check (string `source` up to 50 000 characters, positive `w` and `h`), and the source to the clipboard's plain text; verify with Vitest tests for a round trip through `serializeBoard` and `parseBoard`, refused objects (no source, a source too long, `w` of 0), and the clipboard text of a copied diagram
- [ ] 1.3 Add `engine/mermaid.ts` (Mermaid loaded with `import()`, the fixed configuration with `securityLevel: "stricter"` and `imageLabels: false`, the cache of sources with drawn, pending and failed states, the drawn size from the `viewBox`, the last drawn source per object) and draw diagrams in `render.ts` (the image fitted into the box, the grey box while pending, "Mermaid error" without a drawing); add the diagrams' states to the `?test` hook; verify with Vitest tests for reading the `viewBox` size and fitting a drawing into a box, and browser tests for "A sequence diagram", "A mind map", "A flowchart box" (outline dark, inside white), "Broken source in a file" (board part) and "An image in a label" (no request to another host)
- [ ] 1.4 Settle the theme variables by drawing each diagram type once and looking at it, and check a diagram at 400% zoom for sharpness (make the image follow the zoom if it is blurry); record both in the design if they change it
- [ ] 1.5 Treat diagrams as boxes in hit testing, bounds, the eraser, connectors (ends stick, and keep their place when the size changes) and resizing (proportions kept), and skip them when restyling; verify with Vitest tests for hit testing and bounds, and browser tests for "Select a diagram", "Click inside a diagram", "Arrow to a diagram", "Diagram keeps its proportions" and "A diagram in the selection"

## 2. Inserting and editing

- [ ] 2.1 Add `insertDiagram()`, the key `M`, the toolbar's Mermaid button, `onOpenSourceEditor`, the edit session (`editSource`, `setSource`, `endEdit`, recorded as one update with connector follow-ups), the size that follows the source at the diagram's scale, and `EngineState.diagram`; verify with browser tests for "Insert with the key", "Typing an M", "Undo inserting", "Larger after a resize" and "A diagram grows"
- [ ] 2.2 Add `Inspector.svelte` (open on the first visit, collapse and expand, the state in `localStorage`, the board, toolbar and zoom display to its left; the source text box with the 300 ms pause, the error line and "Open editor" for one selected diagram, the hint otherwise), and move the browser tests that draw beyond the board's new right edge; verify with browser tests for "First visit", "Collapse", "Collapsed after a reload", "A diagram selected", "A rectangle selected" and "Typing letters and Delete", and that the whole browser suite passes with the inspector open
- [ ] 2.3 Add `SourceEditor.svelte` (a modal `<dialog>`, moved by its title bar, resizable, Escape and Close, the source with the cursor in it, the error line, the 300 ms pause) opened from the inspector, a double-click with Select, and inserting; verify with browser tests for "Add a box", "Half-typed line", "Write in the editor", "The page waits", "Resize the editor", "Edit a diagram from Select" and "Undo a source edit"
- [ ] 2.4 Write the decision record on the inspector and the window-modal editor with `python3 dev/new_adr.py`, and describe diagrams, the inspector and the editor in `README.md`; verify with `python3 dev/check_adr.py` and that the keys and buttons the README names match the browser tests

## 3. Clipboard and export

- [ ] 3.1 Paste plain text as a diagram when `mermaid.parse` accepts it, centred under the pointer, and as text otherwise; verify with browser tests for "Paste Mermaid from a wiki", "Text that only starts like Mermaid", the existing "Paste a word", and "Copy a diagram into a chat"
- [ ] 3.2 Export diagrams: Mermaid's SVG nested into `toSvg` through a lookup function, the PNG drawn from the same image, and `exportImage` waiting until every exported diagram is drawn or failed; verify with Vitest tests for the nested `svg` element and its box, and browser tests for "A diagram in an SVG" and a PNG of a diagram with dark pixels inside its area
- [ ] 3.3 Write the decision record on drawing diagrams with the bundled Mermaid from their source, and describe pasting and exporting diagrams in `README.md`; verify with `python3 dev/check_adr.py`

## 4. Trying it

- [ ] 4.1 The owner inserts, edits and pastes diagrams of several types, uses the inspector and the editor, and exports a board with diagrams; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
