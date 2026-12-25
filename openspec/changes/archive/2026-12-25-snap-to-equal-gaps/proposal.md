# Proposal

## Why

User interfaces are rows of equal parts: knobs, buttons, fields. Snapping knows edges, middles and the grid. Distribute makes
gaps equal, but only afterwards and with at least three objects selected (issue #420).

## What Changes

- What is moved near others in a row or column snaps to where its gap is the same as the one between them: after the last,
  before the first, and in the middle between two.
- The equal gaps show as short lines with their length, all of them at once.
- An edge or a middle that is as close wins, otherwise the nearest does, across and down each for itself.
- Ctrl and the switch for snapping to objects turn it off, as they do for edges and middles.

No key is new or changed, and nothing is added to the file format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `layout`: a requirement for equal gaps.

## Impact

`web/src/engine/snap.ts`, the move in the Select tool, README, `docs/missing-features.md` and the glossary. Resizing does not
snap to the size of a neighbour.
