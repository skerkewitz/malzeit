## MODIFIED Requirements

### Requirement: The grid
G or its button SHALL switch the grid on and off.
While on, thin darker lines SHALL
show the grid's size apart, twice as far each time they would be less than 10 screen pixels apart.
What is moved and a new note SHALL have their top left corner on the lines; corners being drawn or
resized, and loose ends of connectors, SHALL lie on them. The pen SHALL ignore the grid. In a frame,
the frame's own grid SHALL hold (see `frames`). An object within reach SHALL win over the grid.

#### Scenario: Switch the grid on
- **WHEN** the user presses G on a board that has no grid
- **THEN** the board is plain grey before and shows the grid after, and G again hides it

#### Scenario: Draw on the grid
- **WHEN** the grid is on and the user draws a rectangle from (103, 98) to (215, 164)
- **THEN** its corners are at (100, 100) and (220, 160)

#### Scenario: Move and place on the grid
- **WHEN** the grid is on, the user moves a rectangle, and places a note
- **THEN** the top left corner of each is on a crossing of the grid

#### Scenario: A hand-drawn circle on the grid
- **WHEN** the grid is on, the user draws a circle with the pen and then moves it
- **THEN** it is where the pen drew it at first, and after the move the top left corner of the box around it is on a crossing of the grid

#### Scenario: A line on the grid
- **WHEN** the grid is on and the user draws a line on an empty part of the board
- **THEN** both its ends are on crossings of the grid

### Requirement: One grid for the board
A board SHALL have one grid, on or off and of one size, for everybody: a change SHALL show for everyone
in the room, and when two people change it at once the last SHALL win. It SHALL be saved in the
board's file and kept with the board in the browser. Each change of it SHALL be one change that can be
undone.

#### Scenario: Everybody's grid
- **WHEN** Anna and Stefan are in a room, Anna switches the grid off, and Stefan chooses Large
- **THEN** both boards show the grid with large squares

#### Scenario: Join a board with a grid
- **WHEN** Anna shares her new board, and Stefan joins
- **THEN** Stefan's board shows the grid

#### Scenario: A new room has the grid
- **WHEN** Anna and Stefan are in a room, Anna switches the grid off and starts a new room, and Stefan joins it
- **THEN** both boards show the grid

#### Scenario: The grid is in the file
- **WHEN** the user switches the grid off, saves the board, starts a new board and opens the file
- **THEN** the new board shows the grid, and the opened one shows none

#### Scenario: Undo the grid
- **WHEN** the user presses G on a new board and then Ctrl+Z
- **THEN** the grid shows again, and Ctrl+Y switches it off

### Requirement: Snapping to objects is a choice of the browser
Whether things snap to objects SHALL be kept in the browser and hold for every board in it; it SHALL be
on at first. It SHALL NOT be saved in files or shared in a room.

#### Scenario: After a reload
- **WHEN** the user switches the grid off and snapping to objects off, and reloads the page
- **THEN** the grid is off, as it was on the board, and snapping to objects off

## ADDED Requirements

### Requirement: A new board has the grid
A new board, the first one in a browser included, SHALL start with the grid on, with squares of 20
units, as part of the board. It SHALL still count as empty, and undoing SHALL NOT switch the grid
off. A board saved or kept without a grid SHALL open with the grid off.

#### Scenario: A new board shows the grid
- **WHEN** the user opens malzeit in a browser for the first time and presses G
- **THEN** the board shows the grid before and is plain grey after

#### Scenario: A new board with its grid is empty
- **WHEN** the user starts a new board, presses Ctrl+Z and then opens a file
- **THEN** the grid still shows after Ctrl+Z, and the file replaces the board without a question

#### Scenario: A board saved without a grid
- **WHEN** the user opens a file that has no grid saved in it
- **THEN** the board shows no grid
