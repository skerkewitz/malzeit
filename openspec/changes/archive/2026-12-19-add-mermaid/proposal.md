# Proposal

## Why

In calls at work, people explain flows, sequences and structures that are faster to type than
to draw: a login flow, who calls whom, a mind map of options. The vision puts Mermaid blocks
whose source can be edited again into the first version, and many colleagues already write
Mermaid in wikis and tickets.

## What Changes

- **Mermaid diagrams on the board**: a new object that holds Mermaid source text and shows the
  diagram Mermaid draws from it. Every diagram type Mermaid offers is supported.
- **Insert**: the toolbar's Mermaid button and the key `M` put a diagram with a small starter
  flowchart under the pointer (or in the middle of the board), select it and open the source
  editor.
- **Paste**: plain text that Mermaid reads as a diagram, such as a block copied from a wiki,
  becomes a Mermaid diagram instead of a text object.
- **Inspector**: a new panel on the right edge of the window shows the attributes of the
  selection. In this change it shows the source of a selected Mermaid diagram in a text box,
  with an error line and a button that opens the source editor; for other selections it says
  that there is nothing to edit there yet. The panel is always present and can be collapsed to
  a narrow strip; the board takes the rest of the window.
- **Source editor**: a floating, resizable panel for longer source. It is window-modal: the
  rest of the page is dimmed and cannot be used until the editor is closed, so there is only
  ever one. Double-clicking a diagram opens it too.
- **Live updates**: the diagram redraws shortly after typing stops, from the inspector or the
  editor. While the source has an error, the last good diagram stays and the error shows.
  One editing session is one undo step.
- **Look**: diagrams are drawn in malzeit's style: black lines and text, white fills, the
  board's font. Styling diagrams individually comes later.
- **With the other tools**: diagrams can be selected, moved, resized (always in proportion),
  erased, copied, cut, pasted, saved, opened, kept in the browser and exported; arrows stick
  to them. Colours and widths do not change them.
- **Safety**: a diagram's source cannot make malzeit load anything from another host or run
  scripts, also when it comes from a file or the clipboard (ADR-6HK9Y204).
- **Keys in dialogs and fields**: typing in the inspector or the editor does not reach the
  board.

## Capabilities

### New Capabilities

- `mermaid-diagrams`: Mermaid diagrams as board objects: inserting them, the starter source,
  pasting Mermaid text, the source editor, live updates and errors, size and proportions, the
  look, what counts as one change, and that a source cannot reach outside.
- `inspector`: the panel on the right edge that shows the attributes of the selection, how it
  is collapsed and expanded, and how the board shares the window with it.

### Modified Capabilities

- `selection`: a click inside a Mermaid diagram selects it; a double-click opens its source
  editor.
- `move-and-resize`: a selection with a Mermaid diagram always keeps its proportions.
- `connectors`: ends stick to Mermaid diagrams, and stay in place when a diagram's size
  changes with its source.
- `eraser`: a Mermaid diagram counts as a whole, like a note.
- `drawing-style`: colours and widths leave Mermaid diagrams unchanged.
- `clipboard`: pasted Mermaid text becomes a diagram; a copied diagram arrives in other
  programs as its source; without the pointer over the canvas, a paste lands in the middle of
  the canvas, which no longer is the middle of the window.
- `canvas-navigation`: the canvas fills the window beside the inspector; the zoom resets
  around the centre of the canvas.
- `board-files`: an opened board is fitted into the canvas.
- `board-export`: an SVG export holds a diagram as the vector drawing Mermaid makes.
- `undo-history`: inserting a diagram and one editing session of its source are one change
  each.

## Impact

- `web/package.json`: Mermaid (13.0.0, MIT) as a dependency, bundled into the build. Each
  diagram type is a chunk of its own that the browser loads on first use; the first page load
  stays small. The build grows by about 3 MB.
- `web/src/engine/`: the Mermaid object type in `types.ts` and the format check, a module that
  renders sources to images and caches them, drawing, hit testing, bounds, resizing and the
  SVG export of diagrams, insertion, source changes as one undo step, and paste detection.
- `web/src/ui/`: the inspector panel, the source editor, the Mermaid toolbar button, and the
  layout that puts the board beside the inspector.
- `web/tests/` and `web/e2e/`: tests for the format, rendering, the inspector and the editor,
  pasting, undo, export, and that no request leaves the server. Browser tests that draw near
  the right edge move left, as the inspector takes the right edge of the window.
- No change to the Python server; older malzeit refuses a file with a diagram as one that
  holds something it cannot draw.
- Two new decision records: selection attributes are edited in an inspector on the right edge
  with a window-modal editor for long text; Mermaid diagrams are drawn by the bundled Mermaid
  library from their source, with the strictest security setting.
- `README.md` describes diagrams and the inspector.
