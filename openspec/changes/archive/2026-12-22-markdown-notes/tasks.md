# Tasks

## 1. Formatted text in the engine

- [x] 1.1 Parsed form and layout in `web/src/engine/richText.ts` (blocks, spans, lines of runs, markers, shrink to fit); verified by `web/tests/richText.test.ts`
- [x] 1.2 Markdown reader in `web/src/engine/markdown.ts` for the marks of the sticky-notes spec, with unclosed marks, nested bold and italic, marks inside code and list depth; verified by `web/tests/markdown.test.ts`
- [x] 1.3 Optional font style in `Measure` and `fontFor`, and `Painter.runs` on the canvas and in the SVG; verified by `web/tests/export.test.ts` ("writes the formatted text of a Markdown note")

## 2. Notes

- [x] 2.1 `markdown?: true` on `NoteObject`, checked on the way in, and the version 13 reading step's comment in `format.ts`; verified by `web/tests/format.test.ts`
- [x] 2.2 A Markdown note draws its formatted text aligned left; the open note's field shows the source aligned left; verified by browser tests of "A checklist", "Bold and a heading", "A Markdown note is aligned left" and "Open a formatted note"
- [x] 2.3 `Style.noteMarkdown`, `remarked`, `setNoteMarkdown` and the note tool's `styleChanged` and `finish`; verified by `web/tests/style.test.ts` and the browser tests of "Turn Markdown off for a note" and "Plain notes placed next"

## 3. Inspector

- [x] 3.1 Markdown and Plain in the inspector's note style, from `StyleChoice.markdown`; verified by `web/tests/styleChoice.test.ts` and the browser tests of "The note tool shows Markdown" and "A plain and a Markdown note selected"

## 4. Files, exports and documents

- [x] 4.1 Browser tests of "Markdown comes back", "An old note" and "A Markdown note in an SVG", the old note read from the 0.6.0 fixture with marks put into its text
- [x] 4.2 Bring `docs/ui-philosophy.md`, `docs/missing-features.md` and `README.md` in step where they describe notes; check with a read-through
- [x] 4.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
