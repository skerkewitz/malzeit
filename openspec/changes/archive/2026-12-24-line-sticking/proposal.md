# Proposal

## Why

Ends of lines go onto connection points so that nobody has to aim. In four places that help is missing or in the way: a box in a
larger box or beside another one is not found (issue #370), a click near a connection point leaves a tiny arrow (issue #371), a
drag from a dot that is taken back on its own object connects to the object below (issue #372), and lines
recognised from the pen get no such help, although they need it most (issue #396).

## What Changes

- Near several objects an end goes onto the nearest connection point, whichever object it belongs to. This holds for a frame's
  points too. A point behind a frame does not count.
- A drag is measured from where the pointer was pressed, so a click adds nothing. Neither does a line whose ends both go onto one point.
- Released on the object it came from, a drag from a dot adds nothing, whatever lies underneath.
- Both ends of a line recognised from the pen, live or with Tidy up, go onto connection points as those of the line tool do.
- Existing boards look as before: the file format and the messages of a room do not change, and no stuck end moves on opening.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: "The nearest connection point wins" is new; "Ends snap to connection points" names the pen; "Ends stick to a frame's edge" leaves the points to the new one.
- `connect-from-dots`: "Drag an arrow from a dot" says what a release on the first object means where objects overlap.
- `shape-tools`: "A click draws no shape" says from where a drag is measured.
- `shape-recognition`: "Recognised lines stick" includes connection points and Tidy up.

## Impact

- `web/src/engine/tools/`: `dots.ts` (which point), `shape.ts`, `connecting.ts`, `pen.ts`; `web/src/engine/tidy.ts` and `engine.ts` for Tidy up.
- A new decision record. `docs/missing-features.md`.
