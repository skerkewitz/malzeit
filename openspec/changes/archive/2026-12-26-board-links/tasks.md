# Tasks

## 1. Engine

- [x] 1.1 The address in the Markdown reader; verified by `web/tests/markdown.test.ts`
- [x] 1.2 Targets, names, Copy link's text and links in copies; verified by `web/tests/board-links.test.ts` and `web/tests/clipboard.test.ts`
- [x] 1.3 Dead links as drawn, and links in an SVG; verified by `web/tests/export.test.ts`
- [x] 1.4 The jump; verified by `web/tests/boardSearch.test.ts`

## 2. Page

- [x] 2.1 Ctrl+click, tooltip, dead links, Zen Mode, copies; verified by `web/e2e/board-links.spec.ts` and `web/e2e/board-links-room.spec.ts`
- [x] 2.2 Copy link in the inspector and in More; verified by `web/e2e/board-links.spec.ts` and `web/e2e/more-menu.spec.ts`

## 3. The agent's tool and documents

- [x] 3.1 `marks.py` and a shared case in `testdata/texts/`; `SKILL.md` says how to write a link
- [x] 3.2 ADR-6J688RHJ, glossary, UI philosophy, missing features in step
- [x] 3.3 Every check of `dev/verify.py` passes
