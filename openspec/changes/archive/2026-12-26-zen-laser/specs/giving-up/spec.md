## MODIFIED Requirements

### Requirement: Giving up moving the view
Escape while the view is moved with the middle button or with Space SHALL put the view back to where it was at the press. When the
user zoomed during a drag, giving that up SHALL put the zoom back too.

#### Scenario: Give up panning
- **WHEN** the user drags with the middle button, presses Escape, moves on and lets go
- **THEN** the view is where it was before the drag

#### Scenario: Give up panning in Zen Mode
- **WHEN** the user pans in Zen Mode with the middle button, or with the left after `K`, presses Escape before letting go, lets go and presses Escape again
- **THEN** the view goes back and Zen Mode stays on, and the second Escape leaves it

#### Scenario: Give up a drag with zooming
- **WHEN** the user draws a rectangle, turns the wheel meanwhile and presses Escape before letting go
- **THEN** the board is empty, and the view and the zoom are as before the drag

### Requirement: The order in which things end
Each press of Escape SHALL end the first of these that there is:

1. a drag, or something else unfinished, such as a polygon;
2. what is open, the topmost first: a dialog, menu, popover, editor or field, or the words offered for an arrow, and
   last the search;
3. Zen Mode, with the laser pointer on or off (see `laser-pointer`);
4. being inside a group, then the selection;
5. the active tool (see "Escape picks Select" in `tool-selection`);
6. following a person (see `presence`).

#### Scenario: One thing with each press
- **WHEN** the shape tool is active with the menu open, or the Grids popover of a selected frame is open, or the keyboard shortcuts are open over a palette, and the user presses Escape twice
- **THEN** the first press closes the menu, the popover or the dialog and nothing else, and the second picks Select, clears the selection or closes the palette

#### Scenario: Zen Mode before the tool
- **WHEN** the pen is active in Zen Mode and the user presses Escape twice
- **THEN** the first press leaves Zen Mode with the pen still active, and the second picks Select
