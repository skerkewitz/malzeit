# Design

## Context

The engine keeps one `Style` for new objects, for as long as the page is open; the browser stores none of it. `styleAfter`
says what a pick changes in it.

## Goals / Non-Goals

**Goals:** one rule in one function, and a text size for each kind of object.

**Non-Goals:** taking over position and size (#406); new settings on the list.

## Decisions

- The list is ADR-6J3DSGBV. `styleAfter` gets the kinds of objects a pick was for: those selected or in the pinned bar that
  are not locked, or without any the kind the tool makes. Markdown and the text size are kept by kind from that.
- `newTextOn` gives the text settings of a new shape or connector. All ways to one that take the font and Markdown of new
  objects take the size there too: the tools, recognized strokes, Tidy up, a shape at the end of an arrow from a note, and
  the first arrow from a dot.
- What has a look of its own keeps it: copies, pasted objects, a later arrow from a dot (it looks like the connector drawn
  last), Convert to shapes (it looks like the diagram) and the legend. Pasted words are a text and have its size.

## Risks / Trade-offs

- A size picked for one shape stays for the next shapes until another is picked, as a colour does. The inspector shows it
  while the shape tool is active.
