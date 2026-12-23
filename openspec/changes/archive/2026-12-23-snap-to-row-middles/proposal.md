# Proposal

## Why

Rows of a frame serve as lanes, for example in a Git flow diagram, but nothing helps to centre a
label, a circle or a line in one (issue #265). Only the edges of columns and rows attract today.

## What Changes

- The middle of what is moved, and the loose end of a connector, snaps to the middle of a visible
  column or row within 6 screen pixels. Of edge and middle, the nearer wins.
- A middle that is nearer than an object goes before the object. Otherwise a neighbour slightly off
  the middle would keep everything after it off the middle too. Edges stay behind objects.
- A thin line across the frame shows while something lies on such a middle.
- Of a column or row that is cut off at the frame's edge, the middle is that of the part that shows,
  as its edges are.
- Resizing and drawing shapes do not snap to middles. Files, rooms and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: "Snap to the middles of columns and rows" is new; "Snap to columns and rows" stays as it is.

## Impact

- `web/src/engine/snap.ts` and `layers.ts`, and the tools that move objects and draw connectors.
- `README.md`.
