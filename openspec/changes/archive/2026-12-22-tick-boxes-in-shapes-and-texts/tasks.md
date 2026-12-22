# Tasks

## 1. The gesture

- [x] 1.1 One search for links and boxes in `web/src/engine/tools/select.ts`; verified by `web/tests/select.test.ts`
- [x] 1.2 Browser tests for shapes and texts in `web/e2e/shape-ticks.spec.ts`

## 2. Rooms

- [x] 2.1 A tick that crosses the deletion of a shape's text, in `web/src/engine/ticks.ts`; verified by `web/tests/ticks.test.ts` and `web/tests/convergence.test.ts`, whose random runs now tick in shapes and texts too
- [x] 2.2 Browser tests of the scenarios in `shared-board`

## 3. Records and documents

- [x] 3.1 Decision record that amends ADR-6HX080GS; `python3 dev/check_adr.py` passes
- [x] 3.2 Bring `README.md`, `docs/missing-features.md` and `docs/ui-philosophy.md` in step
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
