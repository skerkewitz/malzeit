# Tasks

## 1. Text

- [x] 1.1 Both properties in the format, with cases for the agent's tool; verified by `web/tests/object-cases.test.ts` and `agent/tests/`
- [x] 1.2 Layout, drawing, the fields and the SVG; verified by `web/tests/lettering.test.ts`, the shared cases in `testdata/texts/` and `web/e2e/text-spacing.spec.ts`
- [x] 1.3 Joined scripts and browsers without letter spacing; verified by `web/tests/lettering.test.ts` and `web/e2e/text-spacing.spec.ts`
- [x] 1.4 The agent's tool and its table; verified by `agent/tests/test_measure.py` and `web/e2e/agent-measures.spec.ts`
- [x] 1.5 A board of this version among the old ones; verified by `web/tests/old-versions.test.ts` and `web/e2e/old-versions.spec.ts`

## 2. Setting it

- [x] 2.1 The inspector, new objects and copied styles; verified by `web/tests/lettering.test.ts` and `web/e2e/text-spacing.spec.ts`

## 3. Documents

- [x] 3.1 The decision record, `README.md`, `docs/` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 3.2 Opening and drawing a board of many texts takes as long as before; measured against `develop`
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
