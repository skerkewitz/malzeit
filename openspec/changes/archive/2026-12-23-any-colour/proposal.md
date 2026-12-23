# Proposal

## Why

There are six line colours, six fills and six note colours, and no way to use another one, such as a company's
own (issue #264). Only mind maps take any colour, through the browser's own colour field, which looks different
in every browser.

## What Changes

- A line, text, shape, fill, note or layout grid can have any colour, and every colour but a mind map's can be
  see-through.
- Every colour button opens one palette: today's strong, light and note colours, then the colours used last. One
  click picks and closes. The rows of six and seven swatches stay and get a button for all others.
- Custom… opens a picker in the same place: a wheel, brightness, opacity, and fields for hex, RGB and HSL. The
  board follows while it is open, and closing it makes one change.
- Mind maps and the grids of frames use the same palette and picker.
- Text on a dark note is white.
- **BREAKING** for older versions: boards are saved in format version 17, which malzeit 0.10.0 and older refuse
  with their message about a newer malzeit.

Not part of it: the loupe, and a palette of the document that can be changed. Both come later (issue #264).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: any colour, the palette, the picker, opacity, recently used colours.
- `sticky-notes`: any colour, white text on dark notes.
- `quick-bar`: the fill and the line colour open the palette.
- `inspector`: mind map colours use the palette and the picker.
- `frames`: a grid has any colour.
- `board-files`: which colours a file may hold.
- `board-export`: see-through colours in images.

## Impact

- `web/src/engine/color.ts`, the checks and commands of the engine, both painters.
- `web/src/ui/`: `ColorMenu`, `ColorChoice`, `ColorPicker`, `Popup`.
- The server does not change: it does not look at colours.
- `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`, a new decision record, ADR-6HYDD9RB.
