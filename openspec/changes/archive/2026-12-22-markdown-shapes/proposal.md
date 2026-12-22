# Proposal

## Why

Notes read Markdown (issue #82), with links (#150) and writing keys (#151). Labels in shapes and
texts on the board still show `**API**` with its stars, although a bold word, a short list or a
link is as useful in a box of a diagram as on a note (issue #152).

## What Changes

- Shapes and texts can read their text as Markdown, with the marks, links and writing keys of
  notes. A switch per object, Markdown or Plain, stands in the inspector.
- New shapes and texts have it on; one setting for both, separate from the one for notes. Shapes
  and texts of older boards have it off and look as they did.
- A text without marks looks the same with Markdown on or off.
- In a text object the text's size is the size of its body; headings are larger by the factors of
  notes, and lines break only where typed.
- Each shape has its text centred or aligned left, with Markdown on or off. Centred is the default.
  Centred Markdown centres paragraphs and headings line by line, and a list as one block.
- Files get two properties and the format becomes 14.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-text`: Markdown in shapes, its switch, and the alignment of a shape's text.
- `text-tool`: Markdown in texts, headings in them, and the switch.
- `inspector`: where the switch and the alignment are.
- `board-files`: both properties in files, and what older files get.
- `board-export`: formatted text of shapes and texts in an SVG.

No change in selection, eraser, move-and-resize, quick-bar (both controls are in the inspector
only), clipboard (pasted text becomes a new text and so has Markdown on), undo-history and
shared-board (both properties are ordinary ones, each change one step). connectors: ends stick to a
text's box as before, which is the box of its formatted text. drawing-style: no change to its
requirements.

## Impact

- `web/src/engine/`: `richText.ts` (centred layout, texts without a box to be cut to), `markdown.ts`,
  `shapes.ts`, a new `textObject.ts`, the definitions of note, shape and text, the writers of shapes
  and texts, the style, the SVG painter, `format.ts`.
- `web/src/ui/`: the inspector's style controls and the style choice.
- ADR-6HWXVPPZ records the decisions. No new dependency, no change on the server.
