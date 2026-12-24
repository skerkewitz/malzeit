# Proposal

## Why

An elbow leaves a wide box at the wrong side (issue #385). The spec says it leaves on the side nearest its end, but
malzeit compared shares of the box: on a box 500 wide and 80 high, an end 20 below the top and 70 from the left went out
to the left. The spec also does not say which side wins when two are as near, nor that an end at a connection
point keeps its side. On a wide, low triangle that point lies nearer to the top than to the side it belongs to.

## What Changes

- The nearest side is the one at the smallest distance on the board, for every elbow, also one shaped by hand.
- Of two sides as near, left and right win over top and bottom, and left over right, as today in a square box.
- An end halfway between two opposite sides, as at every connection point, leaves along that middle line, as today.
- Elbows on existing boards change where they left by a side that was not the nearest. The file format stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: "The side an elbow leaves by" is new and says what the nearest side of "Connector routes" is.

## Impact

- `web/src/engine/connectorPath.ts` and `connectors.ts`, `agent/malzeit-room/drawn.py`, and a shared case in
  `testdata/texts/`.
