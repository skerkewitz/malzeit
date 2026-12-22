# layout Specification

## MODIFIED Requirements

### Requirement: The grid
The grid SHALL be off until it is switched on, with G or its button. While on, thin darker lines SHALL
show the grid's size apart, twice as far each time they would be less than 10 screen pixels apart.
What is moved and a new note SHALL have their top left corner on the lines; corners being drawn or
resized, and loose ends of connectors, SHALL lie on them. The pen SHALL ignore the grid. In a frame,
the frame's own grid SHALL hold (see `frames`). An object within reach SHALL win over the grid.

#### Scenario: Switch the grid on
- **WHEN** the user presses G on a new board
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
