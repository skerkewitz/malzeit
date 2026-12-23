# Tasks

## 1. Engine

- [x] 1.1 `look` on diagrams: check, drawing, format 18; verified by `web/tests/mermaid.test.ts`, `web/tests/diagramLooks.test.ts`, `testdata/objects/` and the boards of older versions
- [x] 1.2 Changing the look of several diagrams with their size, as one step, also by pasting a style; verified by `web/tests/copiedStyle.test.ts` and `web/e2e/diagram-looks.spec.ts`
- [x] 1.3 Mind maps, and both conversions; verified by `web/tests/mindmapSettings.test.ts`, `web/tests/flowchart.test.ts`, `web/tests/flowchartSource.test.ts` and `web/e2e/diagram-looks.spec.ts`

## 2. Controls

- [x] 2.1 The look in the inspector, and the mind map colours of each look; verified by `web/e2e/diagram-looks.spec.ts`

## 3. The agent's tool

- [x] 3.1 The look in `agent/malzeit-room/objects.json` and `SKILL.md`; verified by `agent/tests/test_objects.py`, `web/tests/object-cases.test.ts` and `web/e2e/room-agent.spec.ts`

## 4. Documents

- [x] 4.1 The decision record, `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and `web/tests/fixtures/README.md`; check with a read-through
- [x] 4.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
