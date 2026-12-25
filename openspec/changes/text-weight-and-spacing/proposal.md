# Proposal

## Why

Section titles in user interfaces are often capitals set wide and in medium or semibold (issue #421). malzeit has regular, and
bold through Markdown, and no letter spacing.

## What Changes

- Texts and the text in shapes have a weight: Regular, Medium or Semibold. Bold in Markdown and headings stay bold.
- They have a letter spacing from -5% to 50% of the text size, for all of the text but code.
- Both stand in the inspector's section Text after the font, and are not in the quick bar.
- New texts and shapes take over the last pick of both, and Copy style takes them along.
- The board, the field while writing, PNG, SVG and the agent's tool measure them the same.

No new key, and nothing for Escape to end but typing in a field of the inspector, which works as in every other.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "Weights", "Letter spacing", "Letter spacing and joined scripts", "Letter spacing in older browsers" and "Weight and
  letter spacing of new objects" are new.
- `formatted-text`: "Weight and letter spacing in formatted text" is new.
- `inspector`: "Weight and letter spacing in the inspector" is new; "Sections in the inspector" changes.
- `copy-style`, `board-files`, `board-export` and `room-agent` each get one requirement for them.

## Impact

- `web/src/engine/` (text layout, both painters, the fields, styles, the format) and the inspector in `web/src/ui/`.
- `agent/malzeit-room/`, `dev/measure_fonts.py`, `testdata/`, a board of this version in `web/tests/fixtures/`, `docs/` and
  one decision record.
- Notes, texts on connectors, diagrams and the server do not change. Real small capitals are not part of this.
