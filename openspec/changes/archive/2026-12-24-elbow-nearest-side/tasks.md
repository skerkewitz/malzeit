# Tasks

## 1. The side

- [x] 1.1 `sideOf` in `connectorPath.ts` compares distances; verified by unit tests for wide, tall and square boxes, corners and connection points
- [x] 1.2 The same in `agent/malzeit-room/drawn.py`; verified by a shared case in `testdata/texts/` that fails without it
- [x] 1.3 No unshaped elbow runs through a box when the boxes are 24 or more apart; verified by a unit test over places and sizes
- [x] 1.4 Browser tests for the two new scenarios in `web/e2e/connectors.spec.ts`

## 2. Verification

- [x] 2.1 `python3 dev/verify.py` passes in full
