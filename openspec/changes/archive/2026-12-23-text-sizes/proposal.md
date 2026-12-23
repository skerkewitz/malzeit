# Proposal

## Why

Text comes in small, medium and large, 16, 24 and 36. A heading for a whole area of the board needs more. A text
made larger by its handles has a size in between, and the controls can neither show nor set one (issue #301).

## What Changes

- Texts, shapes and connectors take 16, 24, 36, 64 or 96, or a typed size from 4 to 400.
- The field shows any size, also one from the handles. Sizes are called by their number everywhere, since one
  between the five has no name.
- With a text and a shape selected, the inspector shows the size they share, not that of the shape alone.
- Sticky notes keep fitting their text. The fonts of issue #301 are a later change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "Text size" has five sizes and the limits; "The text size control" and
  "The text size in use" are new.
- `shape-text`, `connector-text`: "Text size" and "How a connector's texts look" take the same sizes.
- `quick-bar`: Text size opens the control.
- `inspector`: the sizes are named by their number.

## Impact

- The style commands in `web/src/engine/` and the controls in `web/src/ui/`.
- The file format, the server and rooms do not change: they take any size above 0 already.
- `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and `agent/malzeit-room/SKILL.md`.
