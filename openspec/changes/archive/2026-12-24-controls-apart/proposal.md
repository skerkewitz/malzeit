# Proposal

## Why

Controls lie over each other. With the inspector open in a window up to about 1200 pixels wide, the toolbar covers the
end of the board's name (issue #361), and a notice covers the quick bar when the selection is low on the board (issue
#362). What is covered can be neither read nor clicked.

## What Changes

- The toolbar leaves the middle of the board when the controls at the top left or the folded inspector's bar at the top
  right need the room, just as far as needed. Then the board's name gets shorter, and in a board too narrow for that
  too, the toolbar goes onto a second line.
- The tool's row stays under the toolbar and inside the board.
- A notice shows at the bottom centre of the board where it covers neither a quick bar nor the line with the keys, and
  moves only when one of them would come under it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: "The controls at the top keep clear of each other", "A board too narrow for one line", "The row stays
  under the toolbar", "The toolbar rests while the name is written" and "Where a notice shows" are new.

## Impact

- `web/src/ui/`: the page, the toolbar and its row, the menu with the name, the notice, and the panels placed beside a
  selection, which keep below the toolbar's second line. The engine, the server and the file format do not change.
- `docs/ui-philosophy.md`.
