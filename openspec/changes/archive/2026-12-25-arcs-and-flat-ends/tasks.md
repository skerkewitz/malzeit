# Tasks

## 1. The arc

- [x] 1.1 Its properties in format 20, with cases for the agent's tool; verified by `web/tests/object-cases.test.ts` and `agent/tests/`
- [x] 1.2 Drawing, hitting, text and both exports; verified by `web/tests/arc.test.ts` and `web/e2e/arcs.spec.ts`
- [x] 1.3 Handles and inspector; verified by `web/e2e/arcs.spec.ts`
- [x] 1.4 Ends of connectors, in the app and the agent's tool; verified by the shared cases in `testdata/texts/`
- [x] 1.5 Two people and an agent in a room; verified by `web/e2e/arcs-room.spec.ts`

## 2. Flat ends

- [x] 2.1 Drawing, also at slanted outlines; verified by `web/tests/line-ends.test.ts` and `web/e2e/line-ends.spec.ts`
- [x] 2.2 The inspector, new objects and copied styles; verified by `web/tests/line-ends.test.ts` and `web/e2e/line-ends.spec.ts`

## 3. Documents and old versions

- [x] 3.1 A board of this version among the old ones; verified by `web/tests/old-versions.test.ts` and `web/e2e/old-versions.spec.ts`
- [x] 3.2 The decision records, `README.md`, `docs/` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
