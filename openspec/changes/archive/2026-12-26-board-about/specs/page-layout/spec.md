# page-layout Delta

## MODIFIED Requirements

### Requirement: The menu
A menu button at the top left SHALL open a menu with Open, Save, Description and tags, Export, Find on the board, Insert legend and New board, in a room New room
instead of it, User guide, What shapes mean (see `shape-meanings` for it and the legend), Keyboard shortcuts, Key hints and last About malzeit,
each item showing its key where it has one. Choosing an item SHALL do what its key does and close the menu. Escape or a click elsewhere SHALL close the menu without doing anything.

#### Scenario: Save from the menu
- **WHEN** the board has a rectangle and the user opens the menu and chooses Save
- **THEN** a `.malzeit` file with the rectangle is downloaded and the menu is closed

#### Scenario: Keys shown
- **WHEN** the user opens the menu
- **THEN** Open shows Ctrl+O, Save shows Ctrl+S, Export shows Ctrl+Shift+E (Command on macOS), Find on the board shows Ctrl+F and Keyboard shortcuts shows ?

#### Scenario: Close without choosing
- **WHEN** the menu is open and the user presses Escape
- **THEN** the menu closes and nothing else happens
