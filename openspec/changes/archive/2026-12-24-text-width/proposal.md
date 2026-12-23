# Proposal

## Why

A text never wraps by itself (issue #327). Every caption of more than a few words needs its line breaks typed by hand,
and typed again after each edit. A coding agent has to guess how wide the letters are. The way round it is a shape or a
note, which bring an outline or a paper colour along.

## What Changes

- A text can have a width, set by dragging the left or right side of its frame or typed in the inspector. Its lines
  wrap there, and the height follows from them. The text size stays.
- A corner scales the text as before, and the width with it.
- A double-click on a side, or a button in the inspector, takes the width away.
- A word longer than the width breaks. Long lines of code wrap, or are cut off with the switch that notes and shapes have.
- The field for writing wraps where the board does.
- Texts without a width, which are all existing ones, stay as they are.

Alignment (#278) is not part of this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `text-tool`: "The width of a text" and "Writing in a text with a width" are new; "Markdown in a text" changes.
- `move-and-resize`: "The sides of a text" and "The width of a text at a corner" are new.
- `selection`: "The sides of a selected text show" is new.
- `formatted-text`: "Long lines of code in a text" is new.
- `inspector`: "Text width in the inspector" and "Take the width away in the inspector" are new; "Groups in the inspector" and "Long lines of code in the inspector" change.
- `copy-style`: "The width of a text in a style" is new.
- `board-files`: "Widths of texts in a file" is new.
- `board-export`: "Texts with a width in an export" is new.

## Impact

- `web/src/engine/`: the text object, the shared layout (`textLayout.ts`, `richText.ts`), the Select and Text tools,
  styles and the format; `web/src/ui/` for the inspector's row.
- The file format becomes version 19, for the property `w` of texts and `cutCode` on them. The server does not change.
- `agent/malzeit-room/`, `testdata/objects/`, `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md`, and one
  new decision record.
