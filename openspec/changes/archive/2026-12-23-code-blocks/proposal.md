# Proposal

## Why

Developers paste a command, a stack trace or a few lines of code into a note during a call (issue #185).
Inline code covers a word. Several lines lose their indentation, and a star or a hash in them is read as
Markdown.

## What Changes

- With Markdown on, the lines between two fences of three backticks show as a code block: monospaced, on
  a tinted background, with their spaces, and with nothing in them read as Markdown.
- Long lines wrap at the edge and go on a little further in. A switch in the inspector, Wrap or Cut off,
  ends them at the edge instead, for all selected notes, shapes and connectors with a code block.
- An opening fence without a closing one makes a code block to the end of the text, as on GitHub.
- A language after the opening fence stays in the text and is not shown.
- While writing in a code block, Enter keeps the indent, Tab and Shift+Tab indent, and the formatting
  keys do nothing.
- This holds for notes, shapes, texts and the texts of connectors alike.

Colours by language (#299) and tables (#183) are not part of this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `formatted-text`: "Code blocks", "The background of a code block", "Long lines of code" and "Writing in a code block" are new.
- `board-export`: "Code blocks in an SVG" is new.
- `inspector`: "Long lines of code in the inspector" is new.
- `board-files`: "Long lines of code in a file" is new.

## Impact

- `web/src/engine/`: `markdown.ts`, `richText.ts`, `markdownKeys.ts`, `mermaidLabel.ts`, `tools/field.ts`,
  `format.ts`, and `web/src/ui/StyleControls.svelte`.
- The file format becomes version 18, for the new property `cutCode`; the server does not change. A Markdown text that already holds fences shows
  them as a code block from now on.
- `README.md`, `docs/missing-features.md`, `agent/malzeit-room/SKILL.md`, and two new decision records.
