# Design

## Context

The strokes of the pen already have everything a mark needs but its ink: points, a colour, a width, smoothing, selection,
the eraser and the way through a room.

## Goals / Non-Goals

**Goals:** marked text stays as readable as before, on the board, in both exports and while drawing.

**Non-Goals:** the laser pointer (issue #408), `==word==` in Markdown, and marks that stick to the text below them.

## Decisions

- A mark is a stroke with `highlight: true`, and it is drawn by multiplying (ADR-6J3XA533).
- What is being drawn lies on a canvas of its own above the board, where multiplying would find nothing below it. While
  the highlighter draws, a third canvas takes the stroke, and the browser multiplies that whole canvas with the board.
- The highlighter's colour and width are two more fields of the style for new objects. A pick for selected marks changes these
  two, one for other lines the pen's, and one for both changes both.
- Six light colours of its own. The pen's are too dark: text under a multiplied blue or black is hard to read.
- Shift makes the whole stroke straight from its start, as it does for a line. Letting go gives back what was drawn by hand.

## Risks / Trade-offs

- On a dark fill a yellow mark can hardly be seen, as with ink → accepted. A light text on that fill does take the colour.
- A program that shows SVG without blend modes paints the mark opaque over what it marks → said in the pull request; PNG has
  no such problem.
- Multiplying costs drawing time → measured against the same board with pen strokes; the numbers are in ADR-6J3XA533.
