# Proposal

## Why

The controls carry the browser's own `title` tooltips: late, in another look, never on keyboard
focus, and missing on some controls (issue #135). A tooltip with the key next to the name is how
people learn the keys.

## What Changes

- Every control shows a tooltip of malzeit's own with its name, its key in a badge and, where it
  matters, its current setting in a second line.
- It shows after a short rest of the pointer or on keyboard focus, and never catches a click.
- The native `title` tooltips are gone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: new requirements "Tooltips", "When a tooltip shows" and "Where a tooltip goes".

## Impact

`web/src/ui/tooltip.ts`, `placement.ts`, `keys.ts`, `global.css` and every component with a
control; browser tests; `docs/ui-philosophy.md`. Nothing in the engine.
