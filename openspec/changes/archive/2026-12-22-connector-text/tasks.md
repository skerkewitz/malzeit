# Tasks

## 1. Object and layout

- [x] 1.1 Properties, checks and format version 15; unit tests in `web/tests/format.test.ts`
- [x] 1.2 Layout of the three texts in `connectorText.ts`: gap, beside, ends; unit tests in `web/tests/connector-text.test.ts`
- [x] 1.3 Drawing, bounds, hit testing, plain text and SVG use the layout; unit tests

## 2. Writing and controls

- [x] 2.1 Writer for one of the three texts, with the conflict question per text; unit and browser tests
- [x] 2.2 Select tool: double-click, Enter, sliding the text, handles below the text; browser tests
- [x] 2.3 More menu, text size and Markdown in the inspector; browser tests
- [x] 2.4 Recognised lines and arrows: Markdown on, texts swap when turned; unit tests

## 3. Files, room and documents

- [x] 3.1 Fixtures of format 15 and a check that older files look as before
- [x] 3.2 Browser tests in a room with two people
- [x] 3.3 Record ADR-6HXBF8E1; `README.md`, `docs/missing-features.md`, `docs/vision.md`, `docs/ui-philosophy.md`, `web/CLAUDE.md` in step
- [x] 3.4 `python3 dev/verify.py` passes in full
