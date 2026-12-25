# Design

## Context

`transform` of each type already scales its box, points, control points, crop and, for a text, its size. What it leaves are the
lengths that resizing keeps.

## Goals / Non-Goals

**Goals:** one way to scale for the drag and the percentage; a new length is one entry.

**Non-Goals:** libraries (issue #81), snapping to the size of a neighbour, a command in the agent's tool.

## Decisions

- Each type of object lists its remaining lengths with their limits as `lengths` in its definition (ADR-6J4X1K7F).
- Scaling always starts from the objects as they were at the press or when the popover opened, so a value that stopped at its
  limit loses nothing within one drag.
- The preview of the popover replaces how objects are drawn, as the preview of a style does, and changes nothing on the board.
- Alt is read with Shift and Ctrl from the pointer and the keys, so a drag follows it while the pointer rests.

## Risks / Trade-offs

- A desktop that takes Alt with a drag for moving windows never sends it: Scale… does the same.
- Down and up again in two steps can give other values where a limit was reached. The spec says so.
- The space between a shape's edge and its text, and between a note's, is no property and stays, so a text can wrap
  otherwise at a small size.
