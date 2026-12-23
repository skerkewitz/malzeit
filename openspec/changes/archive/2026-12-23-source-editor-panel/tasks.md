# Tasks

## 1. The panel

- [x] 1.1 The engine asks the writer of a source for what is typed and tells it the end of the edit; verified by `web/tests/editSession.test.ts`
- [x] 1.2 The source editor leaves the page usable and closes with the edit; verified by `web/e2e/source-panel.spec.ts` and `web/e2e/source-panel-room.spec.ts`

## 2. The jump

- [x] 2.1 Find the part under the pointer and its place in the source; verified by `web/e2e/source-jump.spec.ts`

## 3. Documents

- [x] 3.1 The record that amends ADR-6HKVVH0Q; verified by `python3 dev/check_adr.py`
- [x] 3.2 Bring `README.md`, `docs/ui-philosophy.md` and `docs/missing-features.md` in step; check with a read-through
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
