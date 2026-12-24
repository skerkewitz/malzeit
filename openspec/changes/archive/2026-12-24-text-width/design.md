# Design

## Context

A text stores its top left corner and its size; its box is measured from its lines. Notes and shapes wrap with
`wrapText` and `layoutRich`.

## Goals / Non-Goals

**Goals:** a width that wraps, on the layout that exists, and no change to any text without one.

**Non-Goals:** alignment (#278), a height of a text's own, a width for new texts chosen beforehand.

## Decisions

- The width is the optional property `w`, there is no `h`, and why is in the new record. `w` is in the geometry a room
  sends as one change already.
- `textBox` gives `w` as the width of the box, also when the lines are shorter, so that the side is where it was
  dragged and #278 has a box to align in.
- Only the text a browser shows in its field decides where lines break while writing, and browsers also break after a
  hyphen and around a dash. The shared layout takes a switch for that, on for texts only: in notes and shapes it would
  move the lines of existing boards.
- The whole side can be dragged, 6 pixels to each side of the frame's line, with a handle in its middle to show it.
- Copy style treats the width like the corners of a rectangle: only a text that has one gives or takes it. A caption's
  style on a one-line label therefore does not wrap the label.

## Risks / Trade-offs

- Languages written without spaces, and rare signs, can still break elsewhere in the field than on the board, as in
  notes and shapes.
- A table whose columns do not fit breaks its words, as in a note.
