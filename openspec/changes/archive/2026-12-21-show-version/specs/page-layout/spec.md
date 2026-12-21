## MODIFIED Requirements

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

## ADDED Requirements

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
