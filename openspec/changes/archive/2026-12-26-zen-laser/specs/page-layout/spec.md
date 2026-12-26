## MODIFIED Requirements

### Requirement: Zen Mode does not change the board
In Zen Mode a drag with the left button SHALL draw with the laser pointer or, after `K`, pan (see `laser-pointer`); a trail is not on the board. The middle
button SHALL pan, the wheel SHALL zoom, and `1` SHALL show the whole board. Clicks, the other keys of the board, among
them undo and redo, pasting and dropped files SHALL change nothing. Ctrl+click on a link SHALL open it (see "Opening a link in Zen Mode" in `formatted-text`).

#### Scenario: Drag and zoom
- **WHEN** the pen is active and the user drags in Zen Mode with the left and with the middle button, turns the wheel, presses `K` and drags with the left button
- **THEN** the first drag moves nothing, the others move the board and the wheel zooms, and nothing is drawn on the board

#### Scenario: Keys, pasting and files
- **WHEN** the user presses Ctrl+Z, Ctrl+A and Delete, pastes a text, drops a picture and double-clicks a note in Zen Mode
- **THEN** the board is as it was

#### Scenario: The whole board in Zen Mode
- **WHEN** the user has panned away in Zen Mode and presses 1, then 2 and W
- **THEN** all objects are in the window, Zen Mode stays on, and no overview map shows, then or after leaving
