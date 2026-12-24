# Design

## Context

Shift and Ctrl are read in the tools and drags of `web/src/engine/tools/`, the keys of a polygon in `polygonDraft.ts`. The
mind map editor has had a line with its keys since it was built.

## Goals / Non-Goals

**Goals:** the keys of the present action, true for this very action, in one place.

**Non-Goals:** new keys, or other meanings. Keys that count before a press, such as Shift+click or Alt for a lasso: nothing is
going on then, and the board stays quiet.

## Decisions

- **The code that reads a key says what it does** (the decision record of this change). `Tool.hints()` gives the keys and
  a few words as data. The Select tool's drags are a union, and the function over it has no default case, so a new kind of drag does
  not compile until it says which keys it has.
- **The hints do not depend on the keys that are held**, or the line would change while a key goes down. They depend on the
  action and on where it is: Ctrl shows only while there is something to snap or stick to.
- **The engine tells the hints apart from its state**, since the state costs more to make and a key would make it anew.
- **Below the other controls.** The line comes first after the board in the page, so that a panel lies over it and never under
  it, and it lets the pointer through.
- **During a drag while cropping** Enter and Escape stay in the line though they wait for the release, and so do the keys of a polygon
  during a click. Taking them out would make the line flicker with each press.

## Risks / Trade-offs

- A key that is read and not named. `web/tests/key-hints.test.ts` makes each drag with and without each key and compares what
  comes out with what the hints say, in both directions.
