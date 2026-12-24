# Spec Delta

## MODIFIED Requirements

### Requirement: The grid
G or its button SHALL switch the grid on and off. While on, thin darker lines SHALL show the grid's
size apart, twice as far each time they would be less than 10 screen pixels apart.
What is moved and a new note SHALL have their top left corner on the lines; corners being drawn or
resized, and loose ends of connectors, SHALL lie on them (but see
"Place freely"). The pen SHALL ignore the grid. In a frame,
the frame's own grid SHALL hold (see `frames`). An object within reach SHALL win over it.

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

### Requirement: Place freely
While Ctrl (Command on macOS) is held during a drag, nothing SHALL snap.
With Shift a line keeps its angle, so the end being drawn or dragged SHALL snap neither to a grid nor to columns and rows. Where
proportions are kept, only one side of what is resized SHALL snap.

#### Scenario: Hold Ctrl
- **WHEN** the user drags a rectangle to 4 pixels from the edge of another with Ctrl held
- **THEN** it is where the pointer took it, 4 pixels off, and no line shows

#### Scenario: A line with Shift
- **WHEN** the grid is on and the user draws a line with Shift held from (103, 98) to (217, 105)
- **THEN** it starts on a crossing of the grid and is horizontal, and its end is where the pointer was and not on a crossing
