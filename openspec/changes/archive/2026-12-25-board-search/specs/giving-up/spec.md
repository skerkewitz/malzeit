# Spec Delta

## MODIFIED Requirements

### Requirement: The order in which things end
Each press of Escape SHALL end the first of these that there is:

1. a drag, or something else unfinished, such as a polygon;
2. what is open, the topmost first: a dialog, menu, popover, editor or field, or the words offered for an arrow, and
   last the search;
3. Zen Mode;
4. being inside a group, then the selection;
5. the active tool (see "Escape picks Select" in `tool-selection`);
6. following a person (see `presence`).

#### Scenario: One thing with each press
- **WHEN** the shape tool is active with the menu open, or the Grids popover of a selected frame is open, or the keyboard shortcuts are open over a palette, and the user presses Escape twice
- **THEN** the first press closes the menu, the popover or the dialog and nothing else, and the second picks Select, clears the selection or closes the palette

#### Scenario: Zen Mode before the tool
- **WHEN** the pen is active in Zen Mode and the user presses Escape twice
- **THEN** the first press leaves Zen Mode with the pen still active, and the second picks Select

## ADDED Requirements

### Requirement: Escape and the search
Escape SHALL close the search (see `board-search`) with its present hit selected, after everything else that is open or unfinished on the board. With the cursor in the field of the search it SHALL close it at once.

#### Scenario: Escape ends what is unfinished first
- **WHEN** the search is open and the user writes in a note and presses Escape, and then sets two corners of a polygon and presses Escape twice
- **THEN** the first press ends the writing, the second drops the polygon, and the third closes the search
