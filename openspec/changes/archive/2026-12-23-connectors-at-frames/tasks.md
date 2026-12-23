# Tasks

## 1. Ends at frames

- [x] 1.1 Stick to the edge and the name, on the edge, after what lies there; verified by `web/tests/dots.test.ts`, `web/tests/connectors.test.ts` and the browser tests of "Ends stick to a frame's edge"
- [x] 1.2 Draw up to the edge from either side, and route elbows by it; verified by `web/tests/connectorPath.test.ts` and the browser tests of "Connectors come to a frame from either side"

## 2. The cross

- [x] 2.1 The head, its icons and its place in the lists; verified by `web/tests/connectorPath.test.ts` and the browser test of "A cross"

## 3. Files, records and documents

- [x] 3.1 Format version 17; verified by the browser tests of "Ends at frames and crosses in a file"
- [x] 3.2 Decision record; `python3 dev/check_adr.py` passes
- [x] 3.3 Bring `README.md`, `docs/missing-features.md` and `docs/ui-philosophy.md` in step; check with a read-through
- [x] 3.4 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
