# Tasks

## 1. Engine

- [x] 1.1 An elbow goes round the two objects it connects, and every other keeps its way; verified by `web/tests/elbowWay.test.ts` and `web/e2e/elbow-round-boxes.spec.ts`
- [x] 1.2 Its segments can be moved, and both exports show it; verified by `web/tests/elbowWay.test.ts` and `web/e2e/elbow-round-boxes.spec.ts`
- [x] 1.3 Large boards do not get slower; check by timing the derivation of a board full of elbows before and after

## 2. Agent

- [x] 2.1 The agent's tool works out the same way; verified by `agent/tests/test_measure.py` and `web/tests/text-cases.test.ts` with the shared cases

## 3. Documents

- [x] 3.1 Decision record, `README.md`, `docs/vision.md` and `docs/missing-features.md`; check with a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
