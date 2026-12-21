# Proposal

## Why

Three widths are too few, and as three wide buttons they take much room in the pen's row, the quick
bar and the inspector (issue #159). Miro offers a line of stops with an exact value.

## What Changes

- One width control everywhere: a track with ten stops, 1 to 24, and a field for the exact width.
  Shift, the wheel and the arrow keys give finer steps. In the quick bar and the pen's row it opens
  from one button.
- A drag shows the width live and is one change, as is a burst of the wheel or of keys.
- Text has a size of its own, small, medium or large, no longer tied to the width.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: the widths, the width control, the text size.
- `quick-bar`: the Width and Text size buttons.
- `inspector`: the width control and the text size for texts.
- `page-layout`: the pen's tooltip names the width.

## Impact

`web/src/engine/style.ts` and `engine.ts` (widths, a preview, the text size), `web/src/ui/`
(`WidthControl.svelte`, `WidthMenu.svelte`, `StyleControls.svelte`). No change to the file format:
a width was already any number above 0.
