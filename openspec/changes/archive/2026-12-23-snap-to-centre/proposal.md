# Proposal

## Why

Arrows that point at the middle of a circle and end at its edge, as in a Git flow diagram, have to be aimed
by eye, and on small objects the connection points on the sides pull them away (issue #267). Heads also
reach into the outline of the object by half the arrow's width.

## What Changes

- The centre of an object shows and attracts ends of connectors as its four connection points do. The nearest
  of the five wins.
- An elbow from the centre leaves by the side that faces its other end.
- The painted tip of a head ends at the outer edge of the outline, whatever the widths, for every end drawn at
  an outline. Ends without a head join the outline as before.
- Files, the room's messages and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: the centre, which side an elbow leaves it by, and where a head ends.

## Impact

- `web/src/engine/connectorPath.ts`, `connectors.ts` and `tools/dots.ts`.
- A new decision record, ADR-6HY9VH73, which amends ADR-6HXW913W.
- `README.md`, `docs/vision.md` and `docs/missing-features.md`.
