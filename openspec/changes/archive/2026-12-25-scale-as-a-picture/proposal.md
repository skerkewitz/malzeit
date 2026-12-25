# Proposal

## Why

Resizing keeps line widths, text sizes in shapes and corner radii, which is right for diagrams. Something built from many
objects, such as a knob or a symbol in a mockup, falls apart that way: at half its size its lines are too thick, its corners too
round and its labels too large (issue #415).

## What Changes

- Scaling: what is selected gets larger or smaller as one picture, always in proportion, with its line widths, text sizes, corner
  radii and the grids of its frames. Resizing stays as it is.
- Alt held while a corner handle is dragged scales. It can be pressed and released during the drag. Alt with a drag on an empty
  spot stays the lasso. `web/src/engine/keys.ts` has no other command for Alt at a corner handle.
- "Scale…" in the More menu opens a small popover for a percentage, shown on the board while it is typed. It is also the way
  where the desktop keeps Alt with a drag for itself, as some on Linux do.
- The hint bar names Alt while a corner is dragged, when it makes a difference.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `move-and-resize`: scaling with Alt and by a percentage, and what it changes; resizing points to it.
- `quick-bar`: Scale… in the More menu, and its popover.
- `key-hints`: Alt while something is resized.
- `keyboard-shortcuts`: what Alt does at a corner handle.
- `frames`: scaling a frame takes what it holds along.
- `connectors`: an end stays stuck to an object that is not scaled with it.
- `undo-history`: a scaling is one change.

## Impact

The engine (`scale.ts`, `objects/lengths.ts`, the Select tool) and the quick bar. The file format, the server and the agent's tool
stay as they are: a scaled object is an object with other numbers.
