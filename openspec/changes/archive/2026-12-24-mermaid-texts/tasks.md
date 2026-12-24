# Tasks

## 1. A source that is too long

- [x] 1.1 The source editor and the inspector say so, keep the text and offer Discard; verified by `web/e2e/long-source.spec.ts`
- [x] 1.2 Someone else's change leaves the text alone; verified by `web/e2e/source-panel-room.spec.ts`
- [x] 1.3 The mind map editor says why a change has no room; verified by `web/e2e/mindmap.spec.ts`

## 2. Signs and names

- [x] 2.1 One place for signs, used by the conversion and the names; verified by `web/tests/flowchart.test.ts`, `web/tests/mindmap.test.ts` and `web/e2e/flowchart.spec.ts`
- [x] 2.2 A rename keeps what was not touched; verified by `web/tests/mindmap.test.ts` and `web/e2e/mindmap.spec.ts`

## 3. Documents

- [x] 3.1 Decision records, `docs/ui-philosophy.md`; check with `python3 dev/check_adr.py` and a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
