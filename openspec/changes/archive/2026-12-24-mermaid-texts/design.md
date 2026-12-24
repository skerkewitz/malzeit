# Design

## Context

`withSource` in the engine left a diagram as it was when the source was over the limit, and `drawSource` did nothing. Two short
lists of names stood in `flowchart.ts` and `mindmapNames.ts`. A rename wrote the whole name anew.

## Goals / Non-Goals

**Goals:** no typed text goes without a word; what Mermaid draws is what a conversion and a name show.

**Non-Goals:** another limit; keeping a text that is too long when the page closes.

## Decisions

- The text that is too long is kept in the page beside the diagram, and no question is asked on closing (ADR-6J37SAJG).
- Signs come from Mermaid's own table, and a rename works on the pieces of the name (ADR-6J37SARZ).
- A sign that shows as a blank, such as `#nbsp;`, is a blank in a shape's text and in the field of a name.
- In a Markdown label a sign written as an entity gets a backslash where malzeit's Markdown would read it as a mark:
  `#42;` is a star in Mermaid's drawing, never the start of italic.
- The mind map editor has no text to keep but one name. It refuses the change and says why; the name stays in the field.

## Other ways to a source

- A text pasted on the board that is over the limit becomes a text object, with all of it, as any text that is no diagram.
- A file with a source over the limit is refused as a whole with a message, as before.
- Others in a room and agents cannot send such a source: their own side has the same limit. When someone changes the source
  while a text that is too long is open, the text stays, and Discard leads to their source.
- Making a diagram of shapes had its message already.

## Risks / Trade-offs

- A kept text can be older than the diagram's source. The editor shows it with its message and with Discard.
- Stars and underscores that Mermaid formats inside a word (`2*3*4`) stay as written only while no other mark is touched;
  otherwise all plain ones become entities, as before.
