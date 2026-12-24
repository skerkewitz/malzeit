## MODIFIED Requirements

### Requirement: The grids of a frame
Each frame SHALL have a list of layout grids, which can be empty, the same for everybody. Inside
the frame its visible grids SHALL take the place of the board's grid, on the screen and for what
snaps there; a frame without any SHALL have none. A new frame SHALL have the smallest squares that
show in the frame around it, or in no frame the board's, and no grid where none show. Each change of
the list SHALL be one change that can be undone, and of two at once the last SHALL win.

#### Scenario: Two frames, two grids
- **WHEN** the board's grid is off, one frame has a grid of large squares and another has none
- **THEN** the grid shows in the first only, and a rectangle drawn there has its corners on it, counted from the frame's corner

#### Scenario: No grid in a frame
- **WHEN** the board's grid is on, the user removes the only grid of a frame and drags a note in it with snapping to objects off
- **THEN** no grid shows in the frame, and the note goes exactly as far as the pointer

#### Scenario: A new frame takes the board's grid
- **WHEN** the board's grid is on with large squares and the user draws a frame
- **THEN** the frame has one grid, of large squares

#### Scenario: Undo a new grid
- **WHEN** a frame has a grid of squares, the user adds a grid of columns and then presses Ctrl+Z
- **THEN** the frame has its grid of squares and no columns

#### Scenario: Grids in a room
- **WHEN** Anna and Stefan are in a room with a frame, and Anna adds a grid of columns to it
- **THEN** Stefan's frame shows the same columns

#### Scenario: A new inner frame takes the squares around it
- **WHEN** a frame has blue squares of 20, columns and hidden squares of 10, and the user draws a frame in it
- **THEN** the new frame has one grid, of blue squares of 20

#### Scenario: No squares around a new inner frame
- **WHEN** the board's grid is on, a frame has no grid and the user draws a frame in it
- **THEN** the new frame has no grid

## ADDED Requirements

### Requirement: Frames snap to the grid around them
A frame that is drawn, moved or resized SHALL snap to the visible grids of the frame it would then belong
to (see "What a frame holds") as any object there does, and to none where that frame shows none; in no
frame, it SHALL snap to the board's grid. Its own grids and those of frames it holds SHALL NOT count.
What is moved or resized together with a frame SHALL go by the same grid as the frame, as one thing.

#### Scenario: Draw a frame in a frame
- **WHEN** the board's grid is on with squares of 20, a frame from (207, 207) to (707, 607) has squares of 20, and the user draws a frame in it from (290, 290) to (450, 450)
- **THEN** the new frame spans (287, 287) to (447, 447), on the lines of the outer frame

#### Scenario: Move and resize an inner frame
- **WHEN** a frame with squares of its own is in a frame that is off the board's grid, and the user moves it and then drags its bottom right corner
- **THEN** its top left corner, and then its bottom right corner, are on crossings of the outer frame's squares

#### Scenario: Columns around an inner frame
- **WHEN** a frame has columns and the user moves a frame in it so that its left edge comes close to a column's
- **THEN** its left edge is on the column's edge

#### Scenario: No grid around an inner frame
- **WHEN** the board's grid is on, a frame has no grid, and the user moves a frame in it with snapping to objects off
- **THEN** the inner frame goes exactly as far as the pointer

#### Scenario: A large frame over a small one
- **WHEN** the user moves a large frame so that its middle is in a small one that is off the board's grid
- **THEN** the large frame's top left corner is on a crossing of the board's grid

#### Scenario: Out of a frame
- **WHEN** the user drags an inner frame out of a frame that is off the board's grid
- **THEN** its top left corner is on a crossing of the board's grid

#### Scenario: Smaller than a frame in it
- **WHEN** a frame on the board holds one that is off the board's grid, and the user makes the outer one smaller than the inner one
- **THEN** the corner dragged is on a crossing of the board's grid

#### Scenario: A frame and a note moved together
- **WHEN** a frame and a note are selected in a frame with squares, and the user drags them
- **THEN** the top left corner of the box around both is on a crossing of the squares, and they are as far apart as before
