# Design

## Context

The board's grid is an entry in the board's list (ADR-6HTW09ZS), and a board without the entry has
the grid off at 20 units (`DEFAULT_GRID` in `web/src/engine/grid.ts`). Most saved and kept boards
have no entry, because nobody touched the grid. A new board is made in three places in
`web/src/ui/App.svelte`: the first start in a browser with nothing kept, New board (and the own
board when nothing is kept for it), and New room.

## Goals / Non-Goals

**Goals:** new boards show the grid, saved boards look as they were left, the grid is the same for
everybody in a room.

**Non-Goals:** lines without snapping. One switch keeps doing both (the decision on #166); showing
the lines without snapping would be a new setting.

## Decisions

- **A new board holds a grid entry that is on.** `newBoard()` in `grid.ts` gives
  `[{"id": "grid", "type": "grid", "on": true, "step": 20}]`, and the three places load it instead of
  an empty list. `DEFAULT_GRID` stays off, so a missing entry means what it meant. Changing
  `DEFAULT_GRID` instead would switch the grid on in every board saved without an entry, including
  boards from before the grid. New ADR, amending ADR-6HTW09ZS.
- **Loading it, not recording it.** The board is put in place with `engine.load`, which forgets the
  history, so Ctrl+Z has nothing to undo. Recording the grid as a change would let Ctrl+Z switch it off.
- **Empty means no objects.** Every check for an empty board already asks for objects only
  (`engine.getObjects()`), never the entries, so a new board with its grid counts as empty with no
  change. A unit test pins that.
- **Rooms.** New room sends the entry to the server with the board, as sharing a board with a grid
  does already, so whoever joins sees the same grid. The server needs no change. Joining a room takes
  the room's board as it is.
- **No new file format.** The entry already exists since format 9, so `FORMAT_VERSION` stays.

## Risks / Trade-offs

- [Browser tests that draw at exact places on a new board now snap, and 109 of them failed] → the
  fixtures start every test on an empty board kept without a grid, as a browser that used 0.6.0
  has, so they test what they were written for. The tests of a new board ask for a fresh browser
  with the option `freshBrowser`. Switching the grid off in each of the 109 tests instead would
  record a change each test then carries in its history.
- [Snapping on new boards changes how drawing feels] → accepted on #166 to try; G switches both off.
