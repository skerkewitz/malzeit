# Tasks

## 1. The area

- [x] 1.1 `drawnBox.ts` measures what is drawn; verified by unit tests in `web/tests/export.test.ts` for text outside a shape, Markdown, lines, heads, connector texts, titles, shadows and cut text
- [x] 1.2 `exportArea` and `pictureArea` use it, PNG and SVG with the same titles left out; verified by browser tests for the scenarios of "Crop", "PNG" and "What a picture shows"
- [x] 1.3 A shape's own box stays without its text; verified by a unit test

## 2. Documents

- [x] 2.1 Decision record and `README.md`; verified by `python3 dev/check_adr.py`
- [x] 2.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
