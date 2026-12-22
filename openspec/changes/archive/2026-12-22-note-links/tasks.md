# Tasks

## 1. Reading and drawing links

- [x] 1.1 `allowedLink`, `[text](address)` and written-out addresses in `web/src/engine/markdown.ts`, the span's `link`; verified by `web/tests/markdown.test.ts`
- [x] 1.2 `link` on laid runs and text runs, the underline, and `linkAt` in `web/src/engine/richText.ts`; verified by `web/tests/richText.test.ts`
- [x] 1.3 Links as `a` elements in the SVG painter; verified by `web/tests/export.test.ts`

## 2. Opening a link

- [x] 2.1 Hover and Ctrl/Cmd+click on a link in the Select tool, `openLink` and the link listener on the engine; verified by the browser tests of "Open a link" and "A click on a link selects the note"
- [x] 2.2 The tooltip for a place on the board in `web/src/ui/tooltip.ts` and `App.svelte`; verified by the browser test of "The address of a link"

## 3. Tests, records and documents

- [x] 3.1 Browser tests of "A written-out address", "An address that is not allowed" and "A link in an SVG"
- [x] 3.2 Decision record for the allowed addresses and the click (`python3 dev/new_adr.py`); `python3 dev/check_adr.py` passes
- [x] 3.3 Bring `docs/missing-features.md`, `docs/ui-philosophy.md`, `README.md` and `docs/vision.md` in step where they describe links or notes; check with a read-through
- [x] 3.4 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
