## MODIFIED Requirements

### Requirement: Zen Mode does not change the board
In Zen Mode a drag with the left or the middle button SHALL pan and the wheel SHALL zoom, and `1` SHALL show the whole board. `K` SHALL let the left button draw with
the laser pointer instead (see `laser-pointer`), whose trail is not on the board. Clicks, the other keys of the board, among
them undo and redo, pasting and dropped files SHALL change nothing. Ctrl+click on a link SHALL open it (see "Opening a link in Zen Mode" in `formatted-text`).

#### Scenario: Drag and zoom
- **WHEN** the pen is active and the user drags with the left button in Zen Mode, and turns the wheel
- **THEN** the board moves and zooms, and nothing is drawn

#### Scenario: Keys, pasting and files
- **WHEN** the user presses Ctrl+Z, Ctrl+A and Delete, pastes a text, drops a picture and double-clicks a note in Zen Mode
- **THEN** the board is as it was

#### Scenario: The whole board in Zen Mode
- **WHEN** the user has panned away in Zen Mode and presses 1, then 2 and W
- **THEN** all objects are in the window, Zen Mode stays on, and no overview map shows, then or after leaving
