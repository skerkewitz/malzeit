# Proposal

## Why

Colours make a few lines of code quicker to read during a call (issue #299). Gosu matters to the people
who use malzeit, and we know of no common highlighter that ships with it.

## What Changes

- A code block whose language malzeit knows shows its code in colours: keywords, texts, numbers, comments,
  annotations and the names in JSON.
- The languages are Gosu, Java, SQL, JSON, and JavaScript with TypeScript, by their usual short names.
- Such a block has a solid background, so that its colours can be read on every note and fill.
- A block in another language, or without one, looks as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `formatted-text`: "Colours in a code block" and "Languages with colours" are new, and "The background of a code block" tells the two
  backgrounds apart.
- `board-export`: "Colours of code in an SVG" is new.

## Impact

- `web/src/engine/`: `codeTokens.ts` and `codeColors.ts` are new; `richText.ts`, `painter.ts`, `render.ts` and
  `export.ts` draw a run in a colour of its own.
- The colours are drawn and not stored: the file format, rooms and the server do not change.
- `README.md`, `docs/missing-features.md`, `web/CLAUDE.md`, `agent/malzeit-room/SKILL.md`, and a new decision
  record.
