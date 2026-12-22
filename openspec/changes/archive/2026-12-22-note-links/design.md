# Design

## Context

Markdown notes are read into blocks of spans and laid out in lines of runs (ADR-6HVXRQRS,
`richText.ts`, `markdown.ts`). The Select tool picks, moves and opens objects; Ctrl or Cmd during
a drag turns snapping off. The canvas, PNG and SVG draw from one description through the painter
(ADR-6HKC2RSF). Boards come from files and other people's browsers, so a note's text is not
trusted. See proposal.md for the why.

## Goals / Non-Goals

**Goals:**
- Links in Markdown notes, opened on Ctrl+click or Cmd+click, without changing any other gesture.
- No address that could run code or reach local files ever becomes clickable, on the board or
  in the SVG.

**Non-Goals:**
- Links in plain notes, shapes and texts (they move onto the formatted layout in #152).
- Autolinks in angle brackets, e-mail addresses written out, reference links, link titles.
- A chip or menu for links; editing a link other than in the note's text.

## Decisions

**The address is checked once, in the reader.** `markdown.ts` gives a span `link` only when the
address passes `allowedLink`: it is parsed with `URL`, which lowers the scheme and drops white
space and control characters around it, and only `http:`, `https:` and `mailto:` pass, the web
ones with a host. The span holds the parsed address, which is what is opened and exported, so
the painter and the click never see an unchecked one. `[text](address)` with any other address
is read as typed, brackets and address included, so what the note would hide is in plain view.
ADR-6HWPPGJK holds the schemes and the click rule.

**Links in the reader.** `[` starts a link when a `]` on the same line is followed by `(`, an
address without spaces and `)`; the text inside is read for emphasis and code like any other, in
the link. Brackets inside the text and parentheses inside the address are balanced, so
`(https://en.wikipedia.org/wiki/Foo_(bar))` keeps its last parenthesis. Written-out addresses are
found in plain text only, not in code or in a link's text: `http://`, `https://` or `www.` at
the start of a word, up to the next space, without punctuation that closes a sentence and
without an unbalanced `)`.

**A link is a run property.** `SpanStyle.link` keeps neighbouring spans of different links
apart; `LaidRun.link` and `TextRun.link` carry it to the painters. The underline is a path drawn
like the strikethrough line, in the text colour. `linkAt` in `richText.ts` finds the run under a
point among the lines that are shown.

**The Select tool owns the click.** Its hover asks the topmost object under the pointer, locked
ones included, for a link; over one the cursor is `pointer` and the engine tells its link
listener the address and the run's box on the screen. A press with Ctrl or Meta on a link starts
a "link" drag that nothing else handles; its release within the click distance opens the address
through `ToolContext.openLink`, which calls `window.open(href, "_blank", "noopener,noreferrer")`.
Opening on the release keeps it inside the user's gesture, so no popup blocker stops it, and a
Ctrl-drag that starts on a link opens nothing. Other tools do not open links: the pen draws and
the note tool writes where it is clicked.

**The tooltip is the controls' tooltip.** `tooltip.ts` gets `tipAt(rect, tip)` and `endTip()`, so
the one tooltip on the page also shows for a place on the board: "Open link [Ctrl+click]" with
the address as its second line. `Ctrl+` is written `⌘` on macOS, as everywhere.

**SVG.** The SVG painter wraps a run with a link in `<a href="…" target="_blank"
rel="noopener noreferrer">`, the address escaped as an attribute. Only the parsed address of an
allowed scheme reaches it.

**No format change.** Links are read from the text each time it is laid out; the format stays at
13 and nothing is added to the file or to room messages.

## Risks / Trade-offs

- [A link that looks like one address and opens another, as `[bank.com](https://evil.example)`]
  → The tooltip shows the real address before the click, as browsers do.
- [Ctrl+click is not found by itself] → The tooltip names it, and the hand shows that the text
  is a link.
- [A Ctrl-drag that starts on a link does not move the note] → It moves from anywhere else on
  the note; a Ctrl-drag only turns snapping off.
- [Opening a page is a request to another host] → It is a navigation the user asks for, in a new
  tab, not a request of malzeit's page; the rule of no external requests (ADR-6HK9Y204) is about
  what the app loads by itself.
