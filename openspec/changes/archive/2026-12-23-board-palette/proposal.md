# Proposal

## Why

Any colour can be drawn with since the picker came, but a colour that is needed again and again, such as
a company's own, has to be found again by everyone: under the colours each browser used last, or by its
hex value. The palette is the same eighteen colours on every board (issue #264, step 3).

## What Changes

- Every board has a palette of its own. It starts with malzeit's eighteen colours, is saved in the file
  and is the same for everybody in a room.
- "+" in the picker puts its colour into the palette, with a name if one is typed.
- Edit palette… in the palette gives colours another name and takes them out, also malzeit's own, which
  one button brings back.
- Where a few colours stand side by side, colours added to the board take the places of those taken out.
- Objects hold their own colour as before, so no change of the palette changes an object.
- Each change of the palette can be undone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "The palette" shows the board's colours; "The palette of the board", "Add a colour to
  the palette", "Edit the palette" and "The few follow the palette" are new.
- `undo-history`: "Palette changes in the history" is new.
- `board-files`: "The palette in a file" is new.

## Impact

- `web/src/engine/boardPalette.ts`, the board, its patches and the file format, which stays version 17
  since no released malzeit writes it yet.
- The colour controls in `web/src/ui/`.
- The server does not change.
- `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and a new decision record.
