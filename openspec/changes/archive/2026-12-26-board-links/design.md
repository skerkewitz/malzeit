# Design

## Context

See proposal.md. The Markdown reader gives a span its checked address as `link`; layouts are kept per object, and an object does not know its board.

## Goals / Non-Goals

**Goals:** links from any text with Markdown to any object of the board. **Non-Goals:** links between boards, a table of contents made by
itself, Presentation Mode.

## Decisions

Which addresses are links, and what a click on them does, is ADR-6J688RHJ.

**The address is checked by its form, the target when it is needed.** The reader takes `#` with eight hexadecimal digits or a whole UUID and does not
look at the board, so a layout holds as long as its object. A dead link takes the same room as a live one.
**The painter knows which links are dead.** `Painter.isDead` is given by whoever draws a whole board; without it every link is drawn as live. An
export of a selection asks the whole board, so the picture looks like the board.
**The jump is the search's `goTo`.** `showObject` calls it with the first text of the object and no words. The page tells the engine what the controls cover
also while the search is closed, and nothing in Zen Mode.
**Links in copies are rewritten in the source.** Only the address between `](` and `)` changes, and as many characters of the ID stay as were written. Code
blocks and inline code are left out.
**Copy link writes in the copy event**, as copying objects does, so it needs neither a secure context nor a field.

## Risks / Trade-offs

- [Two objects share the first eight characters of their IDs] → One in four billion for a pair; the first in drawing order is taken, and the whole ID is exact.
- [Cut and paste gives an object a new ID, so links to it are dead] → As for connectors; the link says so.
