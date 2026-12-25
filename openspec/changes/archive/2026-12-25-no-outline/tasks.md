# Tasks

## 1. The shape

- [x] 1.1 The value `none`, format 20, cases for the agent's tool; verified by `web/tests/object-cases.test.ts`, `web/tests/format.test.ts` and `agent/tests/`
- [x] 1.2 Drawing, hitting and both exports; verified by `web/tests/no-outline.test.ts` and `web/e2e/no-outline.spec.ts`
- [x] 1.3 Ends of connectors, in the app and the agent's tool; verified by the shared cases in `testdata/texts/`
- [x] 1.4 A board of this version among the old ones; verified by `web/tests/old-versions.test.ts` and `web/e2e/old-versions.spec.ts`

## 2. Setting it

- [x] 2.1 The inspector and the quick bar, new shapes, copied styles; verified by `web/tests/no-outline.test.ts` and `web/e2e/no-outline.spec.ts`
- [x] 2.2 Both conversions with Mermaid; verified by `web/tests/flowchart.test.ts`, `web/tests/flowchartSource.test.ts` and `web/e2e/no-outline.spec.ts`
- [x] 2.3 Two people in a room; verified by `web/e2e/no-outline-room.spec.ts` and `web/tests/convergence.test.ts`

## 3. Documents

- [x] 3.1 The decision record, `README.md`, `docs/` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
