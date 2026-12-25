# Design

## Context

`snap.ts` gets the boxes of the objects in view once, at the start of a drag, and looks for the nearest edge or middle at
each move of the pointer. The grid takes over where none is near.

## Goals / Non-Goals

**Goals:** a new part of a row lands at the right distance without a calculation, and a crowded board does not pull everywhere.

**Non-Goals:** snapping to a neighbour's size while resizing, equal gaps while drawing, and any change of Align and Distribute.

## Decisions

- The neighbours are the two nearest boxes on each side that overlap the moved one in the other direction. A gap with
  something in it counts as none. An object that holds the boxes on both sides of a gap, as a panel behind a row of knobs does,
  lies behind them and not between.
- Three places are looked at in each direction: the gap of the two on the left again, that of the two on the right, and the
  middle between the nearest left and right. A place counts only if the lines would show there, so nothing snaps
  without the reason being seen.
- Strokes are left out, however large, as their edges are not where the eye sees them. A group of strokes is one object, as
  for edges.
- An object in a frame looks at what is in the same frame: the frame that the grid is taken from, so the one it would go into.
- A gap wins over the edges of columns and rows by the same rule as over edges of objects: only when it is nearer.
- The gaps are guides like the others, with bars at their ends and their length beside them, rounded to a tenth.

## Risks / Trade-offs

- More work at each move → it is one pass over the boxes in view for each direction; measured on a board of 4,000 objects.
