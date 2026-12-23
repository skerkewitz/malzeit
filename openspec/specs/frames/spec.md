# frames Specification

## Purpose

Areas with a name that keep a large board in order: what lies in a frame belongs to it and goes
along with it.

## Requirements

### Requirement: Draw a frame
With the frame tool, a drag SHALL add a frame with the area it covered. The frame SHALL be named
"Frame 1", or with the next free number, and take in every object and group whose middle is in it and
that is in no other frame. Which tool is active then, and whether the frame is selected, is in
"Back to Select after use" and "Keep the tool" in `tool-selection`. A drag shorter
than 3 screen pixels SHALL add nothing.

#### Scenario: A frame around two rectangles
- **WHEN** Keep the tool is off, the board has two rectangles beside each other and one far away, and the user presses F and drags around the two
- **THEN** a frame named "Frame 1" is there and selected with the Select tool, and it holds the two rectangles

#### Scenario: The next name
- **WHEN** the board has a frame named "Frame 1" and the user draws another
- **THEN** it is named "Frame 2"

### Requirement: How a frame looks
A frame SHALL be a white area with a thin grey edge and its name above its top left corner, as large
on the screen at every zoom and cut to the frame's width. Frames SHALL lie below all other objects.
What sticks out of a frame SHALL stay visible.

#### Scenario: Below what is drawn
- **WHEN** a red filled rectangle is on the board and the user draws a frame around it
- **THEN** the rectangle is still seen in red

#### Scenario: The title when zoomed out
- **WHEN** the user zooms out to 25%
- **THEN** the frame's title is as high on the screen as at 100%

### Requirement: What a frame holds
An object that is drawn, pasted, moved or resized SHALL belong to the topmost frame its middle is in
then, or to none; a group SHALL belong to a frame as a whole. While something is moved, the frame it
would go into SHALL be marked. A frame SHALL hold no other frame. An object SHALL be in the same frame
for everybody in a room.

#### Scenario: Drop into a frame
- **WHEN** the user drags a note from beside a frame into it, and then moves the frame
- **THEN** the frame is marked before the note is dropped, and the note moves along

#### Scenario: Drag out of a frame
- **WHEN** the user drags a rectangle out of its frame and then moves the frame
- **THEN** the rectangle stays where it was dropped

#### Scenario: Draw in a frame
- **WHEN** the user draws a pen stroke in a frame and then moves the frame
- **THEN** the stroke moves along

#### Scenario: Sticking out
- **WHEN** the user drops a note with its middle just inside the edge of a frame
- **THEN** the note belongs to the frame and all of it is seen

#### Scenario: A frame in a room
- **WHEN** Anna and Stefan are in a room, Anna draws a frame, Stefan draws a rectangle in it, and Anna moves the frame
- **THEN** on both boards the rectangle moved with the frame

### Requirement: Pick and move a frame
A press on a frame's title or edge SHALL pick the frame; inside it, clicks and drags SHALL do what they
do on the empty board. Moving a frame SHALL move everything it holds, locked objects as well, and take
in nothing it is moved over. A connector end stuck to something outside SHALL stay there. A box or
lasso SHALL pick a frame when all of it is inside.

#### Scenario: A box in a frame
- **WHEN** a frame holds two notes and the user drags a box around them that starts on an empty place in the frame
- **THEN** the two notes are selected and the frame is not

#### Scenario: Move over an object
- **WHEN** the user moves an empty frame over a rectangle and then moves the frame on
- **THEN** the rectangle is where it was

#### Scenario: An arrow out of a frame
- **WHEN** an arrow joins a rectangle in a frame with one outside, and the user moves the frame
- **THEN** the arrow still sticks to both rectangles

#### Scenario: A locked picture in a frame
- **WHEN** a rectangle in a frame is locked and the user moves the frame
- **THEN** the rectangle moves along and is still locked

### Requirement: Resize a frame
Resizing a frame SHALL leave what it holds where it is. Objects whose middle is then outside SHALL no
longer belong to it, and those in no frame whose middle is then inside SHALL.

#### Scenario: Make a frame smaller
- **WHEN** a frame holds two rectangles side by side, the user drags its bottom right corner to between them and then moves it
- **THEN** only the left rectangle moves along, and neither was scaled

### Requirement: Name a frame
A double-click on a frame's title, Enter with one frame selected, and Rename in More SHALL open the
name for writing where it stands. Enter, Escape and a click elsewhere SHALL finish it. An empty name
SHALL leave the one it had. The inspector SHALL show the name of the one selected frame to edit.

#### Scenario: Rename by double-click
- **WHEN** the user double-clicks the title of a frame, types "Login" and presses Enter
- **THEN** the frame is named "Login"

#### Scenario: Rename in the inspector
- **WHEN** a frame is selected and the user writes "Checkout" into Name in the inspector and presses Enter
- **THEN** the frame's title is "Checkout"

#### Scenario: An empty name
- **WHEN** the user opens the name "Login" of a frame, deletes it and presses Enter
- **THEN** the frame is still named "Login"

### Requirement: Delete or remove a frame
Deleting or cutting a frame SHALL take what it holds with it, but for locked objects, which SHALL stay on
the board. Remove frame in More, and Ctrl+Shift+G with only frames selected, SHALL take away the frame
alone. Each SHALL be one change that can be undone.

#### Scenario: Delete a frame
- **WHEN** a frame with two notes is selected, the user presses Delete and then Ctrl+Z
- **THEN** the board is empty after Delete, and the frame and both notes are back after Ctrl+Z

#### Scenario: Remove only the frame
- **WHEN** a frame with two notes is selected and the user chooses Remove frame in More
- **THEN** the two notes are where they were, and the frame is gone

#### Scenario: A locked note in a deleted frame
- **WHEN** one of two notes in a frame is locked and the user deletes the frame
- **THEN** only the locked note is left

### Requirement: Copy a frame
Copying or duplicating a frame SHALL copy everything it holds, and the copies SHALL belong to the copy
of the frame. A copy of an object without its frame SHALL belong to the frame it is put into.

#### Scenario: Duplicate a frame
- **WHEN** a frame with a note is selected, the user presses Ctrl+D and moves the copy
- **THEN** the copy of the note moves with the copy of the frame, and the first frame and note are where they were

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
Squares SHALL show as thin lines and columns and rows as filled bands, each in its grid's colour, any
colour (see "The palette" in `drawing-style`), and its opacity, 0 to 100%. The opacity in the colour
picker SHALL be that same value. Later grids in the list SHALL show over earlier ones. A new grid of
squares SHALL be black at 10%. Grids SHALL show only inside their frame.

#### Scenario: Red columns
- **WHEN** a frame has a grid of red columns at 10%
- **THEN** a column shows light red, a gutter white, and nothing is drawn outside the frame

#### Scenario: A grid in a colour of its own
- **WHEN** the user opens More grid colours for a grid at 10%, then Custom…, types `#7048e8` into Hex and 40 as the opacity, and closes the picker
- **THEN** the grid has the colour `#7048e8` and its Opacity field shows 40, as one change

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

### Requirement: Snap to the middles of columns and rows
The middle of what is moved in a frame, and a loose end of a connector, SHALL snap to the middle of the
visible part of a column or row as edges do to its edges; the nearer of edge and middle SHALL win. A
middle SHALL also win over an object that is farther away. A thin line across the frame SHALL show while
something lies on a middle. Shapes being drawn or resized SHALL not snap to middles.

#### Scenario: Centre in a row
- **WHEN** a frame from y 0 to 300 has 3 stretched rows without gutter and margin, and the user drags a rectangle 40 high in it so that its middle comes to 154
- **THEN** its middle is at 150, and a line shows across the frame until the button is released

#### Scenario: A neighbour off the middle
- **WHEN** in the same frame a rectangle has its middle at 155, and the user drags another so that its middle comes to 151
- **THEN** its middle is at 150

#### Scenario: A line along a lane
- **WHEN** in the same frame the user draws an arrow from a place at y 147 to one at y 154, both on nothing
- **THEN** both its ends are at 150

#### Scenario: Shapes are not drawn to middles
- **WHEN** in the same frame the user draws a rectangle that ends at y 153
- **THEN** it ends at 153

### Requirement: Show what a frame will hold
While a frame is drawn or resized, every object that it would hold if the user let go there SHALL be
highlighted, and no other.

#### Scenario: Draw a frame around one of two
- **WHEN** the user draws a frame over the middle of one rectangle and only over the edge of another, and has not released yet
- **THEN** the first is highlighted and the second is not

#### Scenario: Make a frame smaller and see what leaves
- **WHEN** a frame holds two rectangles side by side and the user drags its bottom right corner to between them
- **THEN** both are highlighted when the drag begins, and only the left one before the release
