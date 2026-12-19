# page-layout Specification

## Purpose

Where malzeit's controls are on the page, so that what is used every minute is at hand and what
is used once a session stays out of the way of the drawing.

## Requirements

### Requirement: The controls around the board
The page SHALL place its controls around the board: the toolbar at the top centre (see
`tool-selection`), the menu and the board's name at the top left, the view and history controls
at the bottom left, and the inspector along the right edge (see `inspector`). The toolbar, the
menu and the bottom left controls SHALL float over the board as small panels; nothing else SHALL
be shown over the board except the quick bar (see `quick-bar`), dialogs and notices.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

### Requirement: The menu
A menu button at the top left SHALL open a menu with Open, Save, Export and New board, in a room
New room instead of New board, each item showing its key where it has one. Choosing an item
SHALL do what its key does (see `board-files`, `board-export`, `rooms`) and close the menu.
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
dropped, and an emptied field SHALL leave the board without a name. Renaming SHALL NOT be a
step in the undo history and SHALL NOT count as an unsaved change.

#### Scenario: Rename the board
- **WHEN** the user types "architecture" into the name field at the top left and saves
- **THEN** the file is named `architecture.malzeit`, and the page title starts with "architecture"

#### Scenario: Not a change to the board
- **WHEN** the user has just saved the board, renames it to "  api  " and then opens a file
- **THEN** the name was "api", and opening the file asks no question about unsaved changes

### Requirement: Keys in the name field
Keys typed into the board's name field SHALL go into the name and SHALL NOT switch tools, delete
objects or undo board changes. Enter and Escape SHALL leave the field.

#### Scenario: Typing letters and Delete
- **WHEN** a rectangle is selected and the user types `r` into the name field and presses Delete
- **THEN** the name ends in "r", the tool has not changed, and the rectangle is still on the board

### Requirement: Controls do not draw
Clicks and drags on the menu, the name field, the bottom left controls, the quick bar and its
popovers SHALL NOT draw on the canvas below them.

#### Scenario: Click the menu button
- **WHEN** the pen is active and the user clicks the menu button
- **THEN** nothing is drawn and the menu opens
