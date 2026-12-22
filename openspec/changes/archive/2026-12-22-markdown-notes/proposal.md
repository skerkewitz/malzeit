# Proposal

## Why

Notes taken during a call are often short lists, to-dos and a word or two in bold. Today a note
shows its text exactly as typed, so `- [ ] ship it` stays dashes and brackets (issue #82). The
canvas draws text itself, one string per line in one font, so formatting needs a text layout
whose lines hold pieces in different styles. Links in notes (#150), shortcuts while writing
(#151) and formatted text in shapes and texts (#152) build on that layout.

## What Changes

- A note can read its text as Markdown: bold, italic, strikethrough, inline code, headings,
  bullet and numbered lists, and checklists, where `- [ ]` and `- [x]` show as an empty and a
  ticked box. A mark without its partner shows as typed.
- While a note is open for writing it shows its source; when writing ends it shows the
  formatted text. The PNG and SVG exports show the formatted text.
- New notes have Markdown on. A switch per note turns it off, and the note then shows its text
  as typed. The switch is in the inspector with the note colours and works like them: with the
  note tool active it applies to the open note and the notes placed next; with notes selected,
  to them.
- Markdown notes are aligned left, plain notes centred as today; both stay centred vertically.
- Notes from older files, the browser's storage, the clipboard and rooms stay plain and
  centred, so their look does not change.
- Files keep the switch as a note property. The format stays at version 13, which
  0.7.0 introduces; notes of earlier versions read as plain without a conversion.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sticky-notes`: Markdown in notes, the switch, left alignment of Markdown notes, the source
  while writing; "Text fits the note" names the alignment of each kind.
- `inspector`: a new requirement puts the Markdown switch below the note colours.
- `board-export`: a new requirement writes a Markdown note's formatted text into an SVG, each piece in its font.
- `board-files`: files hold whether a note reads Markdown; notes of older files open plain.

No change in selection, eraser, connectors, move-and-resize, quick-bar (the switch is in the
inspector only), clipboard, undo-history (the switch is one step, as a colour is) and
shared-board (the property travels and merges like any other; the text conflict dialog compares
the source text and works unchanged). drawing-style: no change to its requirements; the switch
applies to selected notes the way its rule "Style applies to the selection" describes.

## Impact

- `web/src/engine/`: a new parsed form and layout of formatted text (`richText.ts`), a Markdown
  reader (`markdown.ts`), a painter method for runs in several fonts, the canvas and SVG
  painters, the note's check and drawing, the note tool, the style for new notes and a
  restyle step for the switch. The measure function takes an optional font style.
- `web/src/ui/`: the inspector's style controls and the style choice.
- No new dependency. ADR-6HVXRQRS records the layout model and why the reader is written here.
