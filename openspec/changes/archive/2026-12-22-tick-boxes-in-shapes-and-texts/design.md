# Design

## Context

Ctrl+click ticks a box in a note, and a tick changes one line of the text (ADR-6HX080GS). Shapes and
texts are laid out by the same code as notes and mark their boxes in the same way (ADR-6HWXVPPZ).
`ticks.ts` and the board's history work on any object with a text. Only the search in the Select tool
asks for a note.

## Goals / Non-Goals

**Goals:**
- One search under the pointer for links and boxes, whatever object they are in.

**Non-Goals:**
- Boxes in Mermaid diagrams.
- A change to the format, the messages or the server.

## Decisions

**Links and boxes are found together.** `SelectTool.targetIn` asks each object, from the top, for its
formatted text and looks for a link or a box in it. An object counts as hit when it is hit as usual or
when its text has one of the two under the pointer, which is how a link in a shape without fill was
found already. A search of its own for boxes was the alternative; the two could then disagree about
which object is on top.

**A lock stops a box and not a link.** As in notes: opening a link changes nothing on the board. A box in
a locked object also hides what lies under it, since that is what the user sees there.

**A shape may have no text.** A note's text can be empty, but a shape's is taken away when it is empty.
`mended` treated that as nothing to do, so a tick already sent would have brought back a text the
colleague had deleted. It now sends the removal.

ADR-6HXAY505 records the rule.

## Risks / Trade-offs

- [A shape without fill that shows a box over a note's box takes the click] → It is the box drawn on
  top.
- [The limits ADR-6HX080GS names for ticks that cross hold here too] → Accepted there.
