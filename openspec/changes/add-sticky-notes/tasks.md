# Tasks

## 1. Note object and layout

- [x] 1.1 Add the `note` object type and `fitNote` (wrapping with typed line breaks, spaces and long words, bisection over sizes up to 32 with 16 units of padding); verify with Vitest tests for a short word at the maximum size, a long text smaller and inside the inner box, kept line breaks, a broken long word and an empty text
- [x] 1.2 Add note hit testing (inside the rectangle plus the reach) and `NOTE_COLORS`; verify with Vitest tests for a point in the middle of a note, just outside it within and beyond the reach, and the six colour values with yellow first
- [x] 1.3 Draw notes (fill, soft shadow, centred and clipped text from `fitNote`, cached per note) with the measuring function passed to `drawObject`, and turn `hidden` into `editing` (text left out, note drawn without its text); verify `npm run check`, the unit tests and the existing browser tests pass

## 2. Shared editing field

- [x] 2.1 Move the text tool's field into `tools/field.ts`, with its owner deciding position and font size; verify the text tool's browser tests pass unchanged

## 3. Note tool

- [x] 3.1 Add the note tool (`N`, text cursor): a click places a note centred on the pointer and opens it, a click on a note opens it with the caret at the end, the click that finishes a note places none, an empty note stays; the field wraps, centres and takes its size from `fitNote` while typing, and follows pan and zoom; verify with browser tests for the `sticky-notes` scenarios on placing, writing, finishing, changing, keys and zoom
- [x] 3.2 Record one `add` when a new note closes and one `update` when a changed note closes, and recolour the open note on a note colour; verify with browser tests that undo removes a new note with its text in one step, that the `undo-history` "Undo a note change" scenario holds, and that redo brings both back
- [x] 3.3 Add a browser test that types a forty-word text and checks that it stays inside the note and that the field and the drawn note show the same number of lines; verify it passes

## 4. Toolbar and style

- [x] 4.1 Add `noteColor` to the engine state and to `setColor`, the note button, the note colours in place of the line colours and the widths disabled while the note tool is active; verify with browser tests for the `tool-selection` (eight tools, `N`), `drawing-style` (line colour kept through the note tool) and `sticky-notes` colour scenarios
- [x] 4.2 Let the eraser remove a note touched anywhere inside it; verify with a browser test for the `eraser` scenario and that a stroke across a note is visible and a stroke under a later note is hidden
- [x] 4.3 Describe the note tool, its key and colours in `README.md`; verify the key and colours match the browser tests

## 5. Trying it

- [ ] 5.1 The owner places and writes notes with a real mouse, short and long, in several colours, and reports what feels wrong, in particular the padding and the maximum font size; record the result in the pull request and, if the values change, in `design.md`

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
