# Tasks

## 1. Reading and laying out

- [x] 1.1 The reader finds code blocks; verified by `web/tests/markdown.test.ts`
- [x] 1.2 The layout sets them on a panel and wraps long lines; verified by `web/tests/richText.test.ts` and `web/e2e/code-blocks.spec.ts`
- [x] 1.3 A converted flowchart holds the code as text; verified by `web/tests/flowchartSource.test.ts`
- [x] 1.4 The SVG export draws them; verified by `web/e2e/code-blocks.spec.ts`

- [x] 1.5 Long lines are cut off by choice, saved in format 18; verified by `web/tests/code-lines.test.ts`, `web/tests/object-cases.test.ts`, `agent/tests/test_objects.py` and `web/e2e/code-blocks.spec.ts`

## 2. Writing

- [x] 2.1 Enter, Tab and the formatting keys in a code block; verified by `web/tests/markdownKeys.test.ts` and `web/e2e/code-blocks.spec.ts`

## 3. Documents

- [x] 3.1 Decision records, `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
