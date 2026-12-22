# Proposal

## Why

Black, red, blue, green, orange and grey stand side by side in the quick bar and take the room
of six buttons for one setting. Shape kind, fill, width, text size and connector heads are each
one button already; the line colours are the exception, and `docs/ui-philosophy.md` says that a
choice of one value out of a few in the quick bar is a button with a small menu. The bar also
gets longer in 0.7.0 with the corner radius (#169). Issue #173.

## What Changes

- In the quick bar, the six line colours become one button, Line colour. It shows the colour
  the objects share as a ring, a neutral dashed ring when they differ, so that it cannot be
  taken for the fill beside it, which shows a filled swatch.
- The button opens the six colours with their names in a small menu, the current one marked,
  which closes after a pick, on Escape and on a press outside. A pick changes the objects and the
  style for new ones as a swatch did.
- It sits directly after the fill when shapes alone are selected, and where the colours were
  otherwise. Its tooltip names the setting and the current colour.
- The small menus of the quick bar (kind, fill, line colour, heads, route, text size) open above
  their button when there is no room below and more above, so they stay inside the window.
- Unchanged: the pen's row, the inspector, and the note colours in a note's quick bar, which stay
  side by side.
- Changing a line colour from the quick bar takes two clicks instead of one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-bar`: "What the quick bar holds" names the line colour button and its menu; the
  scenarios that listed the line colours name the button; "Shapes in the quick bar" places it
  beside the fill.
- `drawing-style`: "Six colours" says that the quick bar offers them in a menu.

## Impact

`web/src/ui/StyleControls.svelte` (a `colors` choice between swatches and a menu, used only by
the quick bar), `web/src/ui/Bar.svelte`, `web/src/ui/ChoiceMenu.svelte` (opens above when
there is no room below), the browser tests that clicked a colour in the quick bar,
`docs/ui-philosophy.md`. No change to the file format.
