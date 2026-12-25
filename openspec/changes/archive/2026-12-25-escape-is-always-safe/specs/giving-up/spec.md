# Spec Delta

## ADDED Requirements

### Requirement: Escape is always safe
Each press of Escape SHALL end the innermost thing going on. It SHALL NOT change or lose anything finished; what is not
finished, such as a stroke being drawn, a polygon without its last corner or a half-typed number, it MAY drop. Pressed often enough, it SHALL
always lead back to the plain board: the controls show, Select is active, and nothing is selected, open or being written. Settings,
such as the tool selection lock, a pinned quick bar or the view, SHALL stay, and notices go by themselves.

#### Scenario: Lost in the page
- **WHEN** any tool is active, or something is being drawn, written, cropped or edited, or a menu, popover or dialog is open, or Zen Mode is on, with the tool selection lock on or off, and the user presses Escape until nothing changes any more
- **THEN** the board is as it was, Select is active and nothing is selected, and the lock is as it was

### Requirement: The order in which things end
Each press of Escape SHALL end the first of these that there is:

1. a drag, or something else unfinished, such as a polygon;
2. what is open, the topmost first: a dialog, menu, popover, editor or field, or the words offered for an arrow;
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

### Requirement: One press, however long
Escape held down SHALL count as one press, whatever it ended.

#### Scenario: Escape held down
- **WHEN** the shape tool is active with the menu open, and the user holds Escape down
- **THEN** the menu closes and the shape tool stays active until Escape is pressed again

### Requirement: Where Escape does not lead back
The dialog "This room uses a newer malzeit" (see `rooms`) SHALL be the one exception: Escape SHALL do nothing there, as there is no board to
go back to before the page is reloaded.

#### Scenario: The one exception
- **WHEN** the page says that the room uses a newer malzeit and the user presses Escape
- **THEN** the dialog stays open
