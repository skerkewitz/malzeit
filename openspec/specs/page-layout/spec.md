# page-layout Specification

## Purpose

Where malzeit's controls are on the page, so that what is used every minute is at hand and what
is used once a session stays out of the way of the drawing.

## Requirements

### Requirement: The controls around the board
The page SHALL place its controls around the board: the toolbar at the top centre with the
active tool's row below it (see `tool-selection`), the menu and the board's name at the top left,
the view and history controls at the bottom left, and the inspector on the right (see
`inspector`), as small floating panels. Nothing else SHALL show over the board but the quick bar
(see `quick-bar`), which shows only with Select and Lasso and so never covers a row, dialogs and
notices.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The row under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** its row shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the row
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's row shows

### Requirement: The menu
A menu button at the top left SHALL open a menu with Open, Save, Export and New board, in a room
New room instead of New board, and last About malzeit (see "The version in the menu"), each item
showing its key where it has one. Choosing an item
SHALL do what its key does, where it has one (see `board-files`, `board-export`, `rooms`) and close the menu.
Escape or a click elsewhere SHALL close the menu without doing anything.

#### Scenario: Save from the menu
- **WHEN** the board has a rectangle and the user opens the menu and chooses Save
- **THEN** a `.malzeit` file with the rectangle is downloaded and the menu is closed

#### Scenario: Keys shown
- **WHEN** the user opens the menu
- **THEN** Open shows Ctrl+O, Save shows Ctrl+S and Export shows Ctrl+Shift+E (Command on macOS)

#### Scenario: Close without choosing
- **WHEN** the menu is open and the user presses Escape
- **THEN** the menu closes and nothing else happens

### Requirement: The board's name at the top left
Beside the menu button the page SHALL show the board's name in a field the user can type into.
When the board has no name yet, the field SHALL show the name the next save would use as a
placeholder.

#### Scenario: A board without a name
- **WHEN** the user has never saved, opened or named the board
- **THEN** the name field at the top left is empty and shows the name the next save would use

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
Clicks and drags on the toolbar, the active tool's row, the menu, the name field, the bottom left
controls, the quick bar and its popovers SHALL NOT draw on the canvas below them.

#### Scenario: Click the menu button
- **WHEN** the pen is active and the user clicks the menu button
- **THEN** nothing is drawn and the menu opens

#### Scenario: Click a toolbar button
- **WHEN** the user clicks a toolbar button
- **THEN** nothing is drawn on the canvas

#### Scenario: Click the pen's row
- **WHEN** the pen is active and the user clicks the red colour in its row
- **THEN** nothing is drawn, and the pen is still active with red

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

### Requirement: The version in the menu
The menu's item About malzeit SHALL show the version of the page itself, such as `v0.3.1`, also
when the server runs another one by now, and SHALL open the server's info page (see "The info
page" in `server`) in a new tab, so that the board stays open.

#### Scenario: Which version is this
- **WHEN** the user opens the menu
- **THEN** its last item is About malzeit with the version

#### Scenario: Open the info page from the menu
- **WHEN** the user has drawn a rectangle and chooses About malzeit
- **THEN** the info page opens in a new tab, and the board with the rectangle stays as it was
