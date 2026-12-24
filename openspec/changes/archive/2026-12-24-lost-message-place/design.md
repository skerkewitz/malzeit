# Design

## Context

The message had a fixed place, 60 pixels below the top, or below the toolbar's second line. The row starts 54 pixels
below the top. The change that settled the places of the toolbar and the notice (issues #361 and #362) left it out.

## Goals / Non-Goals

**Goals:** the message covers no control and stays at the top, where people look for it.

**Non-Goals:** its wording, and its place on the viewing page, which has no toolbar.

## Decisions

- The message gives way and not the row, because people go on drawing while it shows.
- Its usual place is 10 pixels below the toolbar, or below the row while one shows. The row reports its height, as the
  toolbar reports its width.
- Where the quick bar comes to that place, the message goes below the bar: the bar is what the user is working with, the
  same reason for which a notice gives way. `lostPlace` uses the search of `noticePlace` upside down, so the message moves
  once and leaves room for the bar above it.
- Unlike a notice, it goes back as soon as its usual place is free. A notice is gone after eight seconds. The message
  may show for minutes, and would otherwise stay in the middle of the board.
- Between the two messages the notice gives way. The message reports its place like a quick bar does, and leaves its own
  report out when it looks for a place.
- Presses go through it, as through the line with the keys. It has nothing to click, and below a row it lies where people
  draw.

## Risks / Trade-offs

- Below a quick bar at the top, the message can lie over a part of the selected object. The object still takes presses there.
- In a window too low for a free place it stays at its usual one and may overlap a quick bar.
