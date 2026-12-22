# Proposal

## Why

Since the board turned light grey (#157), an empty board is a plain grey area: it does not read as
a canvas, and moving or zooming shows nothing on it. With the grid it does (#166). Saved boards
must not change their look, so the grid can be on only for boards made from now on.

## What Changes

- A new board starts with the grid on, at squares of 20 units: the first board in a browser, New
  board, and New room. G or the grid's button switches it off.
- A new board carries its grid as an entry, so the grid is the same for everybody once it is shared.
  A board saved or kept without a grid entry still opens with the grid off, as before.
- A new board with its grid still counts as empty: it is replaced without asking, it has nothing
  to export, and Ctrl+Z on it does not switch the grid off.
- Snapping comes with the grid, as today: one switch for the lines and snapping. On a new board,
  shapes, notes and moved objects snap to the grid from the start; the pen ignores it.
- The scenarios that start from a new board without a grid are rewritten.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `layout`: a new requirement, "A new board has the grid", replaces "off until it is switched on"; the scenarios about
  the grid on a new board, in the file, in a room and after a reload start from a board whose grid
  is on.

## Impact

- `web/src/engine/grid.ts` (what a new board holds) and `web/src/ui/App.svelte` (where a new board
  is made). No change of the file format, the server or the room messages.
- Browser tests that draw at exact places on a new board now draw on a grid.
- A new decision record amends ADR-6HTW09ZS: a missing grid entry still means off, and a new board
  holds an entry with the grid on.
