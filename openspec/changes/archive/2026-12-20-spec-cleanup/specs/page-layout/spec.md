## ADDED Requirements

### Requirement: The controls at the bottom left
At the bottom left of the board the page SHALL show a zoom out button, the zoom as a percentage
and a zoom in button (see "Show and reset the zoom" in `canvas-navigation`), and beside them an
undo and a redo button (see "Undo and redo" in `undo-history`).

#### Scenario: Bottom left on load
- **WHEN** malzeit is opened on an empty board
- **THEN** the bottom left shows zoom out, 100% and zoom in, and beside them the undo and redo buttons

### Requirement: Keys go into a focused text field
While the user writes in a text field, which is the board's name field, a text box or field of
the inspector or of a popover, or a text, note or shape open for writing on the board, the keys
SHALL go into that text: the tool keys, the space bar, Delete, Backspace and Ctrl+Z SHALL NOT
switch tools, pan the view, delete or move objects, or undo board changes.

#### Scenario: Typing letters and Delete
- **WHEN** a rectangle is selected and the user types `r` into the name field and presses Delete
- **THEN** the name ends in "r", the tool has not changed, and the rectangle is still on the board

#### Scenario: Typing letters and Delete in the inspector
- **WHEN** a diagram is selected, the user clicks into the inspector's text box and types `r`, then presses Delete
- **THEN** the source changes, the tool is still Select, and the diagram is still on the board and selected

#### Scenario: Letter in a note
- **WHEN** the user is writing in a note and types "a b r"
- **THEN** the note's text is "a b r", the view has not panned, and the note tool is still active

#### Scenario: Space in a text
- **WHEN** the user is writing a text and types "a b"
- **THEN** the text is "a b" and the view does not pan

#### Scenario: Letters and Delete
- **WHEN** the user writes in a rectangle and types `r`, then presses Delete
- **THEN** the text ends in "r", the rectangle is still on the board, and the tool has not changed

## MODIFIED Requirements

### Requirement: Rename the board
A name typed into the name field SHALL become the board's name: the next save SHALL use it (see
"File name" in `board-files`) and the page title SHALL show it. Spaces at either end SHALL be
dropped, and an emptied field SHALL leave the board without a name. Enter and Escape SHALL leave
the field. Renaming SHALL NOT be a step in the undo history and SHALL NOT count as an unsaved
change.

#### Scenario: Rename the board
- **WHEN** the user types "architecture" into the name field at the top left and saves
- **THEN** the file is named `architecture.malzeit`, and the page title starts with "architecture"

#### Scenario: Not a change to the board
- **WHEN** the user has just saved the board, renames it to "  api  " and then opens a file
- **THEN** the name was "api", and opening the file asks no question about unsaved changes

### Requirement: Controls do not draw
Clicks and drags on the toolbar, the menu, the name field, the bottom left controls, the quick
bar and its popovers SHALL NOT draw on the canvas below them.

#### Scenario: Click the menu button
- **WHEN** the pen is active and the user clicks the menu button
- **THEN** nothing is drawn and the menu opens

#### Scenario: Click a toolbar button
- **WHEN** the user clicks a toolbar button
- **THEN** nothing is drawn on the canvas

## REMOVED Requirements

### Requirement: Keys in the name field
**Reason**: The keys rule is one requirement for every text field now.
**Migration**: "Keys go into a focused text field" in `page-layout` holds the rule and the scenario "Typing letters and Delete"; that Enter and Escape leave the field is in "Rename the board".
