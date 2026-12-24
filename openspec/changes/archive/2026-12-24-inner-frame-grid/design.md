# Design

## Context

Everything that snaps asks for the grid at a point, which is that of the topmost frame there. Frames always got the
board's. The arrow keys move nothing on the board, and aligning, duplicating and the inspector's fields do not go by
the grid, so only drawing, moving and resizing are concerned.

## Goals / Non-Goals

**Goals:** a frame lines up with the lines that show around it.

**Non-Goals:** other snapping, to objects or of things that are no frames; boards that exist.

## Decisions

- The frame around a frame is found by the rule by which it joins one (ADR-6J0YKWCT): the topmost, larger one that the
  middle of its box is in. Both use one function. A large frame moved over a small one therefore stays on the grid below.
- The rule is applied at each step of the drag, to the box before it snaps. A frame being drawn has no size at first,
  so the frame it starts in counts from the first moment. When it grows out of that one, its moving corner goes over to the next grid.
- What is moved and all it holds are left out of the lookup. Size alone would not do: a frame can be made smaller than one it holds.
- Several things moved or resized together snap as one box, as before. With frames among them, the largest one says
  which frame can be around them, and that one grid holds for all.
- A new inner frame takes the smallest visible squares, the ones things snap to, with their colour and opacity, so
  that nothing changes where it is drawn. Columns and rows are not copied: they divide the outer frame's width and height.

## Risks / Trade-offs

- The box before snapping can have its middle in a frame and the snapped one just outside it, by half a square at most.
