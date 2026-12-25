# Page Layout

## MODIFIED Requirements

### Requirement: The menu
A menu button at the top left SHALL open a menu with Open, Save, Export, Find on the board, Insert legend and New board, in a room New room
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

## ADDED Requirements

### Requirement: The user guide in the menu
The menu's item User guide SHALL open malzeit's user guide on the web in a new tab, so that the board stays open. The page
SHALL NOT ask the guide's site for anything before the item is chosen, and SHALL NOT tell the site the address it was opened from,
which in a room is the room's link.

#### Scenario: Open the user guide
- **WHEN** a person in a room chooses User guide in the menu
- **THEN** the guide opens in a new tab, its site is not told where the person came from, the menu is closed, and the room stays open

#### Scenario: Nothing is asked for before the click
- **WHEN** the user opens the menu and closes it again without choosing
- **THEN** the page has asked no host but its own server for anything
