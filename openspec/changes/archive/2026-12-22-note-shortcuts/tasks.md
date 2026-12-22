## 1. Edits

- [x] 1.1 `web/src/engine/markdownKeys.ts`: bold and italic toggles and list continuation as a pure function; `web/tests/markdownKeys.test.ts` covers marks inside and outside the selection, runs of three, underscores, white space at the ends, several lines, an empty selection, every list marker, text after the caret, the empty item and Shift+Enter (`npx vitest run tests/markdownKeys.test.ts` passes)
- [x] 1.2 `EditField` option `markdownKeys` applies an edit through `execCommand("insertText")` with a fallback to `setRangeText`; a unit test checks the fallback (`npm test` passes)
- [x] 1.3 The note tool turns the keys on for Markdown notes (`npm run check` passes)

## 2. Browser tests and documents

- [x] 2.1 `web/e2e/note-shortcuts.spec.ts`: one test per scenario of the delta spec (`python3 dev/check_scenarios.py --check` passes)
- [x] 2.2 ADR for the one undo step through insertText (`python3 dev/check_adr.py` passes)
- [x] 2.3 README key table and `docs/missing-features.md` brought in step; `docs/ui-philosophy.md` needs no change, as no control is added
- [x] 2.4 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
