# Tasks

## 1. Reading and laying out

- [x] 1.1 The reader finds tables as GitHub does; verified by `web/tests/markdown.test.ts`
- [x] 1.2 The layout sets columns, wraps in cells and draws the grid; verified by `web/tests/richText.test.ts` and `web/e2e/tables.spec.ts`
- [x] 1.3 The SVG export shows the grid; verified by `web/e2e/tables.spec.ts`
- [x] 1.4 A converted flowchart holds the table as typed; verified by `web/tests/flowchartSource.test.ts` and `web/e2e/tables.spec.ts`

## 2. Writing

- [x] 2.1 The formatting keys mark cell by cell; verified by `web/tests/markdownKeys.test.ts` and `web/e2e/tables.spec.ts`

## 3. Documents

- [x] 3.1 Decision record, `README.md`, `docs/missing-features.md` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
