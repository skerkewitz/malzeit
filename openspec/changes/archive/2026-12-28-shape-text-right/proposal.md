# Proposal

## Why

Numbers in a column, prices on a card and labels in front of a field line up on the right. The text of a shape can only be centred or
aligned left (issue #523).

## What Changes

- The text of a shape can be aligned right, on the board, while it is written and in exports.
- With Markdown on, paragraphs and headings go to the right. Lists, code blocks and tables stay where they are in centred text.
- The alignment in the popup of Layout has a third choice, in the order Left, Centre, Right. The row says Right.
- The agent's tool knows the value and where the words are.
- Free texts and notes keep the alignment they have (issue #278).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-text`: the third alignment, and what it does to Markdown.
- `formatted-text`: code blocks and tables in text aligned right.
- `inspector`: the third choice in the popup of Layout.
- `board-files`: the value in a file, and format version 22.
- `board-export`: the text in SVG and PNG.

## Impact

- `web/src/engine/`: the check of shapes, the layout of formatted text, the painters, the format.
- `web/src/ui/`: the choice, its icon and the row.
- `agent/malzeit-room/`: `objects.json`, `measure.py`, `drawn.py`, `SKILL.md`; cases in `testdata/`.
- The file format goes to version 22, that of malzeit 0.17.0.
