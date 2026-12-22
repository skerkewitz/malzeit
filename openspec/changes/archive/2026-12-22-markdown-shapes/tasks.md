# Tasks

## 1. Engine

- [x] 1.1 Centred layout, unclipped texts and `ObjectDefinition.formatted`, with links found through it; verified by `web/tests/richText.test.ts`, `shapes.test.ts`, `text.test.ts` and `select.test.ts`
- [x] 1.2 `markdown` on shapes and texts, `textAlign` on shapes, format 14; verified by `web/tests/format.test.ts` and fixtures of 0.7.0 and of this change
- [x] 1.3 Text without marks keeps the plain layout, on the board and in an SVG; verified by `web/tests/export.test.ts`
- [x] 1.4 The setting for new shapes, recognized shapes, new and pasted texts, and the restyle steps; verified by `web/tests/style.test.ts` and browser tests
- [x] 1.5 Writing keys in both fields, and a Markdown shape growing by its formatted text; verified by browser tests

## 2. Inspector

- [x] 2.1 The Markdown switch for shapes and texts and the text alignment; verified by `web/tests/styleChoice.test.ts` and browser tests

## 3. Tests and documents

- [x] 3.1 A browser test for every scenario of the change
- [x] 3.2 ADR-6HWXVPPZ, `README.md`, `docs/vision.md`, `docs/missing-features.md`, `docs/ui-philosophy.md`, `web/CLAUDE.md` in step
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
