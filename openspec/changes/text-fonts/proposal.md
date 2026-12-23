# Proposal

## Why

Text on the board is in the system's font, which is another one on every computer: a note breaks its lines
elsewhere for a colleague in the same room. And there is no way to set a heading or a sketch apart
(issue #301).

## What Changes

- malzeit brings four fonts along: Inter, Source Serif 4, JetBrains Mono and Shantell Sans, called Sans, Serif,
  Mono and Handwritten.
- Notes, shapes, connectors and texts have a font. New ones get Sans, or the font picked last. Objects from
  before keep the system's font, so their lines do not change.
- The font is picked in the inspector, and for texts also in the quick bar. Pointing at one shows it on the
  selected objects, in this browser only.
- Copy style takes the font, and an SVG carries the font files its text is set in.
- Diagrams and the names of frames keep the system's font.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "Fonts", "A font is shown before it is picked" and "Fonts come before the layout" are new.
- `formatted-text`: the font of code.
- `quick-bar`, `inspector`: the font control.
- `copy-style`: the font is part of a style.
- `board-export`: the fonts in an SVG.
- `board-files`: the font in a file.
- `room-agent`: the font of what an agent adds.

## Impact

- The fonts and `dev/cut_fonts.py`, which makes them; `LICENSE-fonts`, `dev/package.py` and
  `dev/check_licences.py`.
- The layout of text, the exports and the style commands in `web/src/engine/`, the controls in `web/src/ui/`.
- `agent/malzeit-room/` and the cases in `testdata/objects/`.
- The file format stays 18, which is not released yet. The server does not change.
- The release zip grows by about 0.75 MB (ADR-6J02RJ9Y).
