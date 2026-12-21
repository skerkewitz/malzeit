# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: The grid of a frame`
- TO: `### Requirement: The grids of a frame`

## MODIFIED Requirements

### Requirement: The grids of a frame
Each frame SHALL have a list of layout grids, which can be empty, the same for everybody. Inside
the frame its visible grids SHALL take the place of the board's grid, on the screen and for what
snaps there; a frame without any SHALL have none. A new frame SHALL have one squares grid of the
board's size when the board's grid is on, else none. Frames themselves SHALL snap to the board's
grid. Each change of the list SHALL be one change that can be undone, and of two at once the
last SHALL win.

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

### Requirement: Frames in files
Frames, their names and grids and what they hold SHALL be saved in the board's file and kept with the
board in the browser.

#### Scenario: Save and open a frame
- **WHEN** the user saves a board with a frame that holds a note, starts a new board, opens the file and moves the frame
- **THEN** the note moves along

#### Scenario: Save and open grids
- **WHEN** the user saves a board with a frame that has a hidden grid of squares and a blue grid of 4 columns, starts a new board and opens the file
- **THEN** the frame has the same two grids, the squares hidden and the columns blue

## ADDED Requirements

### Requirement: Add, change and remove a frame's grids
The Grids popover and the inspector (see `quick-bar`, `inspector`) SHALL add, change, hide and
remove a frame's grids. A new grid SHALL be 12 stretched columns, gutter 20, margin 20, red at
10%. Another kind SHALL keep the grid's colour and take the kind's first values: squares of 20,
or 8 stretched rows, gutter 20, margin 20. Grids from outside the allowed values SHALL be refused.

#### Scenario: Add a grid
- **WHEN** a frame has no grids and the user clicks Add grid in its Grids popover
- **THEN** the frame shows 12 red columns with gutters of 20 and margins of 20

#### Scenario: Columns become rows
- **WHEN** a frame has a blue grid of columns and the user makes it a grid of rows
- **THEN** the frame shows 8 blue rows with gutters of 20 and margins of 20

#### Scenario: Remove a grid
- **WHEN** a frame has a grid of squares and a grid of columns, and the user removes the columns
- **THEN** only the squares show in the frame

### Requirement: Squares
A grid of squares SHALL have squares of 10, 20 or 40 units, counted from the frame's top left
corner, and SHALL be shown and snapped to as the board's grid is (see "The grid" in `layout`).
With several visible grids of squares, things SHALL lie on the smallest.

#### Scenario: Squares of two sizes
- **WHEN** a frame from (0, 0) to (400, 300) has grids of 40 and of 10, and the user draws a rectangle in it from (103, 98) to (215, 164)
- **THEN** its corners are at (100, 100) and (220, 160)

### Requirement: Columns
A grid of columns SHALL divide the frame's width into 1 to 100 columns with a gutter between
them. Stretched, they SHALL fill the width less a margin on each side. Aligned left or right,
columns of a set width SHALL start an offset from that side; centred, they SHALL sit in the
middle. Gutter, margin, width and offset SHALL be 0 to 10000 units, the width at least 1.

#### Scenario: Stretched columns
- **WHEN** a frame from x 0 to 400 has 4 stretched columns with gutter 20 and margin 20
- **THEN** the columns span 20 to 95, 115 to 190, 210 to 285 and 305 to 380

#### Scenario: Columns on the left
- **WHEN** a frame from x 0 to 400 has 3 columns on the left, 60 wide, with gutter 10 and offset 30
- **THEN** the columns span 30 to 90, 100 to 160 and 170 to 230

#### Scenario: Columns in the middle
- **WHEN** a frame from x 0 to 400 has 2 centred columns, 100 wide, with gutter 20
- **THEN** the columns span 90 to 190 and 210 to 310

#### Scenario: Columns on the right
- **WHEN** a frame from x 0 to 400 has 2 columns on the right, 50 wide, with gutter 10 and offset 20
- **THEN** the columns span 270 to 320 and 330 to 380

### Requirement: Rows
A grid of rows SHALL divide the frame's height as a grid of columns divides its width, with the
same values, stretched or at the top, in the middle or at the bottom.

#### Scenario: Stretched rows
- **WHEN** a frame from y 0 to 300 has 3 stretched rows with gutter 0 and margin 0
- **THEN** the rows span 0 to 100, 100 to 200 and 200 to 300

#### Scenario: Rows at the top
- **WHEN** a frame from y 0 to 300 has 2 rows at the top, 40 high, with gutter 10 and offset 0
- **THEN** the rows span 0 to 40 and 50 to 90

### Requirement: Columns and rows that do not fit
Columns and rows SHALL be cut at the frame's edge, and those wholly outside it SHALL neither
show nor be snapped to. A stretched grid whose margins and gutters leave no room SHALL show
nothing and SHALL not be snapped to.

#### Scenario: Too many columns
- **WHEN** a frame from x 0 to 400 has 5 columns on the left, 100 wide, with gutter 20 and offset 0
- **THEN** the frame shows columns from 0 to 100, 120 to 220, 240 to 340 and 360 to 400, and none outside it

#### Scenario: No room
- **WHEN** a frame 100 wide has 10 stretched columns with gutter 20
- **THEN** no columns show, and a rectangle moved in the frame goes exactly as far as the pointer

### Requirement: Grids follow the frame
When a frame is resized or moved, stretched columns and rows SHALL fit its new size and the
others SHALL keep their size, from their side of the frame. What the frame holds SHALL stay where
it is (see "Resize a frame").

#### Scenario: Wider frame
- **WHEN** a frame from x 0 to 400 has 4 stretched columns with gutter 20 and margin 20, and the user drags its right edge to 800
- **THEN** the columns span 20 to 195, 215 to 390, 410 to 585 and 605 to 780, and the objects in the frame are where they were

### Requirement: How a frame's grids look
Squares SHALL show as thin lines and columns and rows as filled bands, each in its grid's colour,
one of the six line colours (see `drawing-style`), and its opacity, 0 to 100%. Later grids in
the list SHALL show over earlier ones. A new grid of squares SHALL be black at 10%. Grids SHALL
show only inside their frame.

#### Scenario: Red columns
- **WHEN** a frame has a grid of red columns at 10%
- **THEN** a column shows light red, a gutter white, and nothing is drawn outside the frame

### Requirement: Hide a grid
A hidden grid SHALL neither show nor be snapped to, and SHALL keep its values until it is shown
again.

#### Scenario: Hide the columns
- **WHEN** a frame has a grid of columns, the user hides it and drags a rectangle in the frame with snapping to objects off
- **THEN** no columns show, and the rectangle goes exactly as far as the pointer

#### Scenario: Show them again
- **WHEN** the user shows the hidden grid of columns again
- **THEN** the same columns show as before

### Requirement: Snap to columns and rows
An edge of what is moved, resized or drawn as a shape in a frame, and a loose end of a connector,
that comes within 6 screen pixels of an edge of a visible column or row SHALL lie on it. An object
within reach SHALL win over a column or row, and a column or row within reach SHALL win over the
squares. The pen SHALL ignore columns and rows.

#### Scenario: Move onto a column
- **WHEN** a frame from x 0 to 400 has 4 stretched columns with gutter 20 and margin 20, and the user drags a rectangle 50 wide in it so that its left edge comes to 117
- **THEN** its left edge is at 115

#### Scenario: The right edge
- **WHEN** in the same frame the user drags the rectangle so that its right edge comes to 192
- **THEN** its right edge is at 190

#### Scenario: Draw on the columns
- **WHEN** in the same frame the user draws a rectangle from (22, 50) to (93, 120)
- **THEN** it spans x 20 to 95

#### Scenario: Columns over squares
- **WHEN** the same frame also has a grid of squares of 10, and the user drags the rectangle so that its left edge comes to 113
- **THEN** its left edge is at 115, the edge of the column, not 110 on the squares
