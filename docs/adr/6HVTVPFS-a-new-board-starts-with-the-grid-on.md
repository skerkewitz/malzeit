# ADR-6HVTVPFS: A new board starts with the grid on

**Context.** Since the board turned light grey (#157), an empty board is a plain grey area, and
moving or zooming shows nothing on it (#166). ADR-6HTW09ZS made the grid an entry of the board's
list and said that a board without the entry has the grid off. Most saved and kept boards have no
entry, because nobody touched their grid, and boards from before the grid have none at all.

**Decision.** A new board starts with the grid on, at 20 units: the first board in a browser, New
board, and New room. It does so by holding the entry `{"id": "grid", "type": "grid", "on": true,
"step": 20}` from the moment it is made. A board without the entry still has the grid off, so a
board saved or kept before this opens as it was left. The entry is put in place as the board is
made, not recorded as a change, so undo cannot switch the grid off. A board counts as empty when
it has no objects; the entry is not one. One switch keeps doing both, the lines and snapping to them.

**Alternatives.** Changing what a missing entry means to "on": one line, but every board saved
without an entry would open with the grid, boards from before the grid included. Lines on and
snapping off by default: a new setting beside the one switch, to be added only if snapping on a new
board turns out to be in the way.

**Consequences.** Amends ADR-6HTW09ZS in what a new board holds; what a missing entry means stays.
The file format, the server and the room messages do not change: a new board is shared and saved
with its entry, as a board with a grid switched on already was. Things drawn on a new board snap to
the grid from the start. Browser tests start on a board kept without a grid unless they ask for a
fresh browser.
