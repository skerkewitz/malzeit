# Proposal

## Why

A small table is a common way to note who does what, or to compare two options, during a call (issue
#183). Its pipes show as typed today.

## What Changes

- With Markdown on, a table written as on GitHub shows as a grid with a bold header, in notes, shapes, texts
  and the texts of connectors. Colons in the line below the header align the columns.
- Cells hold bold, italic, struck-out text, code and links, and the links open as elsewhere.
- Columns are as wide as their content. Where there is less room, they get narrower and the text wraps in the
  cells; a text that shrinks to fit also shrinks before a word of a table breaks.
- What GitHub does not read as a table shows as typed.
- The formatting keys mark cell by cell.
- An SVG and a PNG show the grid, and a flowchart made of shapes holds the table as typed.

The file format does not change. A Markdown text that already holds a table shows it from now on.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `formatted-text`: "Tables", "Alignment in a table", "What counts as a table", "The size of a table" and "Formatting keys in a table" are new.
- `board-export`: "Tables in an SVG" is new.
- `shapes-to-mermaid`: "Tables in a converted flowchart" is new.

## Impact

- `web/src/engine/`: a new `markdownTable.ts`, and `markdown.ts`, `richText.ts`, `markdownKeys.ts` and
  `mermaidLabel.ts`.
- `README.md`, `docs/missing-features.md`, `agent/malzeit-room/SKILL.md` and a new decision record.
