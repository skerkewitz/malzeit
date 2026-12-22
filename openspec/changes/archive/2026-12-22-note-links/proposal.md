# Proposal

## Why

Notes taken in a call often point somewhere: a ticket, a document, a recording. Embedding web
pages, videos or PDFs is not wanted (`docs/missing-features.md`); a link keeps the board small.
Markdown notes (#82) can carry formatting now, but an address in them is only text (issue #150).
Boards come from files and from other people in a room, so what a link may open has to be
checked before it is drawn as one.

## What Changes

- In a note with Markdown on, `[text](address)` shows "text" as a link, and a web address
  written out (`https://…`, `http://…` or `www.…`) is a link to itself. Links are underlined in
  the note's text colour, also inside headings and bold text.
- Only `http:`, `https:` and `mailto:` addresses become links. Any other address, such as
  `javascript:`, `data:` or `file:`, shows as typed and never opens.
- Ctrl+click or Cmd+click on a link, with Select or Lasso, opens it in a new tab that cannot
  reach malzeit. Both keys count on every system. A plain click selects, a drag moves and a
  double-click writes, as before; Ctrl+click on a link leaves the selection alone.
- Resting the pointer on a link shows a hand and a tooltip with the address and the click.
- In an SVG export, links stay links, with the same checked addresses. A PNG cannot hold them.
- The file format does not change: links are read from the note's text. Plain notes show
  addresses as typed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sticky-notes`: links in Markdown notes, which addresses count, how a link is opened and
  shown.
- `board-export`: links in a Markdown note stay links in an SVG.

No change in selection (a plain click on a link selects as on any other part of the note;
Ctrl+click on a link is the note's own rule), eraser, connectors, move-and-resize, quick-bar,
inspector, clipboard, undo-history (opening a link changes nothing on the board), shared-board
(links travel as text) and board-files (no new property, the format stays at 13).

## Impact

- `web/src/engine/`: links in the Markdown reader (`markdown.ts`), the span, the laid run and the
  painter's text run (`richText.ts`, `painter.ts`), the underline, finding the link under a
  point, the SVG painter's `a` elements, the Select tool's hover and Ctrl+click, and a
  listener for the link under the pointer on the engine.
- `web/src/ui/`: the tooltip can be shown for a place on the board, not only for a control.
- No new dependency. A new decision record says which addresses are allowed and how a click
  opens a link.
