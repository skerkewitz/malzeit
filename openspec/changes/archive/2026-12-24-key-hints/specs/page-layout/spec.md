# page-layout Specification

## ADDED Requirements

### Requirement: Where the keys of the present action show
The line with the keys of the present action (see `key-hints`) SHALL be at the bottom centre of the board, above the
controls at the bottom left, and wrap in a narrow window. It SHALL NOT cover any control, and presses and drags SHALL go
through it to the board.

#### Scenario: In a narrow window
- **WHEN** the board is 480 pixels wide and the user has set three corners of a polygon
- **THEN** the line is inside the board and above the controls at the bottom left

#### Scenario: A press on the line
- **WHEN** the line shows and the user clicks in the middle of it to set a corner of a polygon
- **THEN** the corner is set there

### Requirement: Switch the key hints
Key hints in the menu SHALL switch the line with the keys of the present action off and on, and show which it is. It SHALL be on in a new
browser, and the browser SHALL remember the choice.

#### Scenario: Switch them off
- **WHEN** the user chooses Key hints in the menu, reloads the page and draws a rectangle
- **THEN** no line shows, and the menu says that they are off

## MODIFIED Requirements

### Requirement: The controls around the board
Except on the viewing page, the page SHALL place its controls around the board as small floating panels: the toolbar at the
top centre with the active tool's row below it (see `tool-selection`), the menu and the board's name at the top left, the
view and history controls at the bottom left, and the inspector on the right (see `inspector`). Nothing else SHALL show over
the board but the quick bar (see `quick-bar`), which shows only with Select and Lasso, the line with the keys of the present
action, dialogs and notices.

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
A menu button at the top left SHALL open a menu with Open, Save, Export, Insert legend and New board, in a room New room
instead of it, What shapes mean (see `shape-meanings` for both), Key hints and last About malzeit, each item showing its key
where it has one. Choosing an item SHALL do what its key does, where it has one (see `board-files`, `board-export`,
`rooms`), and close the menu. Escape or a click elsewhere SHALL close the menu without doing anything.

#### Scenario: Save from the menu
- **WHEN** the board has a rectangle and the user opens the menu and chooses Save
- **THEN** a `.malzeit` file with the rectangle is downloaded and the menu is closed

#### Scenario: Keys shown
- **WHEN** the user opens the menu
- **THEN** Open shows Ctrl+O, Save shows Ctrl+S and Export shows Ctrl+Shift+E (Command on macOS)

#### Scenario: Close without choosing
- **WHEN** the menu is open and the user presses Escape
- **THEN** the menu closes and nothing else happens

### Requirement: Keys shown while a mind map is edited
While the mind map editor is open, a line at the bottom centre of the board SHALL show its keys:
those for a selected node, while a node is named those for naming, and while one is dragged the one that gives the drag up. It SHALL NOT cover the
controls at the bottom left. A click on it SHALL NOT draw or change the selection.

#### Scenario: The keys change while naming
- **WHEN** the mind map editor is open and the user presses F2
- **THEN** the line shows the keys that finish and take back a name instead of those for a selected node

#### Scenario: The key while a node is dragged
- **WHEN** the user drags a node of a mind map onto another one
- **THEN** the line says that Esc leaves the node where it is, and Escape does that
