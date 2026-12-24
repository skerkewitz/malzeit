# Proposal

## Why

An elbow often runs through the boxes it connects (issue #360): it leaves the first box, turns back over its own line,
crosses the box and reaches the second one from inside. With each side of one box connected to each side of another in 8
places around it, about 100 of 128 elbows do so. The only way round it is to drag the segments by hand.

## What Changes

- An elbow that would run through one of the two objects it connects goes round both, with as few turns as possible.
- Every other elbow keeps the way it has, and so does one whose segments the user moved.
- Boards look different where an elbow ran through its box. The file format does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: "An elbow goes round its objects", "Room beside the boxes" and "Where an elbow keeps its plain way" are new; "Connector routes" says where they apply.

## Impact

- `web/src/engine/`: `connectorPath.ts` and the new `elbowWay.ts`.
- `agent/malzeit-room/drawn.py`, which works out the same way for its warnings, and the shared cases in `testdata/texts/`.
- A new decision record, `README.md`, `docs/vision.md` and `docs/missing-features.md`.
