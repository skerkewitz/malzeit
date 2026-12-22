# Tasks

## 1. Engine

- [x] 1.1 The offer in the engine's state and its end; verified by the browser tests of "When the offer ends"
- [x] 1.2 The connector tool reports new arrows and owns the text field; verified by `web/tests/shapeTool.test.ts`
- [x] 1.3 The command that labels connectors; verified by `web/tests/commands.test.ts`

## 2. Controls

- [x] 2.1 The words in the connector tool's row, also in a narrow window; verified by `web/e2e/arrow-words.spec.ts`
- [x] 2.2 Word in the quick bar; verified by `web/e2e/arrow-words.spec.ts`

## 3. Records and documents

- [x] 3.1 Decision record ADR-6HXDHHVG; `python3 dev/check_adr.py` passes
- [x] 3.2 `README.md`, `docs/vision.md`, `docs/missing-features.md` and `docs/ui-philosophy.md` in step; check with a read-through
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
