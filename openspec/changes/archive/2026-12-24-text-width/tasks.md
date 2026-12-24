# Tasks

## 1. The text

- [x] 1.1 `w` and `cutCode` on texts, format 19, with cases for the agent's tool; verified by `web/tests/object-cases.test.ts`, `web/tests/format.test.ts` and `agent/tests/`
- [x] 1.2 The lines wrap, plain and Markdown, and the box follows; verified by `web/tests/text.test.ts`
- [x] 1.3 Both exports; verified by `web/e2e/text-width.spec.ts`
- [x] 1.4 A board of this version among the old ones; verified by `web/tests/old-versions.test.ts` and `web/e2e/old-versions.spec.ts`

## 2. Setting it

- [x] 2.1 Drag and double-click a side, scale with a corner; verified by `web/e2e/text-width.spec.ts`
- [x] 2.2 The inspector's field and button, and Cut off; verified by `web/e2e/text-width.spec.ts`
- [x] 2.3 Copy style; verified by `web/tests/copiedStyle.test.ts` and `web/e2e/text-width.spec.ts`
- [x] 2.4 Writing wraps where the board does; verified by `web/e2e/text-width.spec.ts`

## 3. Documents

- [x] 3.1 The decision record, `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
