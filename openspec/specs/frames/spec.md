# frames Specification

## Purpose

Areas with a name that keep a large board in order: what lies in a frame belongs to it and goes
along with it.

## Requirements

### Requirement: Draw a frame
With the frame tool, a drag SHALL add a frame with the area it covered. The frame SHALL be named
"Frame 1", or with the next free number, and take in every object, group and smaller frame whose middle is
in it and that is in the same frame as the new one, or like it in none. Which tool is active then, and whether the frame is selected, is in
"Back to Select after use" and "Tool selection lock" in `tool-selection`. A drag shorter
than 3 screen pixels SHALL add nothing.

#### Scenario: A frame around two rectangles
- **WHEN** the tool selection lock is off, the board has two rectangles beside each other and one far away, and the user presses F and drags around the two
- **THEN** a frame named "Frame 1" is there and selected with the Select tool, and it holds the two rectangles

#### Scenario: The next name
- **WHEN** the board has a frame named "Frame 1" and the user draws another
- **THEN** it is named "Frame 2"

#### Scenario: Draw a frame around a frame
- **WHEN** a frame holds a note, the user draws a larger frame around it and moves the larger one
- **THEN** the smaller frame and the note move along

### Requirement: How a frame looks
A frame SHALL be an area, white with a thin grey edge until it is given another fill or outline, with its name in a tab above its top left corner (see "The tab of a frame"). The board SHALL NOT draw the title of an inner
frame, one that is in another frame; the frame keeps its name. What sticks out of a frame SHALL stay
visible.

#### Scenario: Below what is drawn
- **WHEN** a red filled rectangle is on the board and the user draws a frame around it
- **THEN** the rectangle is still seen in red

#### Scenario: The title when zoomed out
- **WHEN** the user zooms out to 25%
- **THEN** the frame's title is as high on the screen as at 100%

#### Scenario: The title of an inner frame
- **WHEN** the user drags the frame "Till" into the frame "Shop", and then out of it
- **THEN** the title of Till is not drawn while it is in Shop, and is drawn again afterwards

### Requirement: What a frame holds
An object that is drawn, pasted, moved or resized SHALL belong to the topmost frame its middle is in
then, or to none; a group SHALL belong to a frame as a whole. A frame SHALL belong to a larger frame in
the same way, never to itself or to one it holds. Frames that lie on each other SHALL stay apart until one
is moved, resized or drawn. While something is moved, the frame it would go into SHALL be marked. An object
SHALL be in the same frame for everybody in a room.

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

#### Scenario: Drop a frame into a frame
- **WHEN** the user drags a frame with a note into a larger frame, and then moves the larger one
- **THEN** the larger frame is marked before the drop, and the smaller one and its note move along

#### Scenario: Frames that lie on each other
- **WHEN** a small frame lies on a large one without being in it, and the user moves the large one
- **THEN** the small frame stays where it was

### Requirement: Pick and move a frame
A press on a frame's tab, where one is drawn, or edge SHALL pick the frame; inside it, clicks and drags SHALL do what they
do on the empty board. Moving a frame SHALL move everything it holds, through all
levels, locked objects as well, and take in nothing it is moved over. A connector end stuck to something outside SHALL stay there. A box or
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

#### Scenario: Where an inner frame's title would be
- **WHEN** the user clicks above the top left corner of an inner frame, and then on its edge
- **THEN** the first click does not pick it, and the second does

#### Scenario: A press beside the name
- **WHEN** the user clicks on the tab of a frame left of the first letter, and then drags from there
- **THEN** the click picks the frame, and the drag moves it with what it holds

### Requirement: Resize a frame
Resizing a frame SHALL leave what it holds where it is. Objects and frames whose middle is then outside
SHALL belong to the frame around it that their middle is in, or to none, and those beside it whose middle
is then inside SHALL belong to it.

#### Scenario: Make a frame smaller
- **WHEN** a frame holds two rectangles side by side, the user drags its bottom right corner to between them and then moves it
- **THEN** only the left rectangle moves along, and neither was scaled

#### Scenario: Make an inner frame smaller
- **WHEN** a note is in a frame that is in another one, and the user makes the inner frame smaller so that the note's middle is outside it
- **THEN** the note belongs to the outer frame

### Requirement: Name a frame
A double-click on a frame's title or edge, Enter with one frame selected, and Rename in More SHALL open the
name for writing where it stands. Enter, Escape and a click elsewhere SHALL finish it. An empty name
SHALL leave the one it had. The inspector SHALL show the name of the one selected frame to edit, also of
an inner frame and of one whose title is hidden, for which a double-click, Enter and More SHALL NOT open it, since the board does not draw it.

#### Scenario: Rename by double-click
- **WHEN** the user double-clicks the title of a frame, types "Login" and presses Enter
- **THEN** the frame is named "Login"

#### Scenario: Rename in the inspector
- **WHEN** a frame is selected and the user writes "Checkout" into Name in the inspector and presses Enter
- **THEN** the frame's title is "Checkout"

#### Scenario: An empty name
- **WHEN** the user opens the name "Login" of a frame, deletes it and presses Enter
- **THEN** the frame is still named "Login"

#### Scenario: Rename an inner frame
- **WHEN** an inner frame is selected, the user presses Enter, and then writes "Till" into Name in the inspector and presses Enter
- **THEN** no field opened on the board, and the frame is named "Till"

#### Scenario: Rename at the edge
- **WHEN** the user double-clicks the right edge of a frame, types "Login" and presses Enter
- **THEN** the frame is named "Login"

### Requirement: Delete or remove a frame
Deleting or cutting a frame SHALL take what it holds with it through all levels, but for what is locked,
which SHALL stay on the board, a locked frame with all it holds. Remove frame in More, and Ctrl+Shift+G with
only frames selected, SHALL take away the frame alone. What stays of a frame that is gone SHALL belong to the
frame around it. Each SHALL be one change that can be undone.

#### Scenario: Delete a frame
- **WHEN** a frame with two notes is selected, the user presses Delete and then Ctrl+Z
- **THEN** the board is empty after Delete, and the frame and both notes are back after Ctrl+Z

#### Scenario: Remove only the frame
- **WHEN** a frame with two notes is selected and the user chooses Remove frame in More
- **THEN** the two notes are where they were, and the frame is gone

#### Scenario: A locked note in a deleted frame
- **WHEN** one of two notes in a frame is locked and the user deletes the frame
- **THEN** only the locked note is left

#### Scenario: Delete a frame with a frame in it
- **WHEN** a frame holds a frame with a note, and the user deletes the outer one and then presses Ctrl+Z
- **THEN** the board is empty, and then both frames and the note are back

#### Scenario: Remove an inner frame
- **WHEN** a frame holds a frame with a note, the user removes the inner frame and moves the outer one
- **THEN** the note moves along

### Requirement: Copy a frame
Copying or duplicating a frame SHALL copy everything it holds, through all levels, and the copies SHALL belong to the copy
of the frame. A copy of an object without its frame SHALL belong to the frame it is put into.

#### Scenario: Duplicate a frame
- **WHEN** a frame with a note is selected, the user presses Ctrl+D and moves the copy
- **THEN** the copy of the note moves with the copy of the frame, and the first frame and note are where they were

#### Scenario: Duplicate a frame with a frame in it
- **WHEN** a frame holds a frame with a note, and the user duplicates the outer one and moves the copy
- **THEN** copies of all three are there, and the copies of the inner frame and the note move along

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

### Requirement: Frames in files
Frames, their names and grids, what they hold and their place in the drawing order SHALL be saved in the board's file and kept with the
board in the browser.

#### Scenario: Save and open a frame
- **WHEN** the user saves a board with a frame that holds a note, starts a new board, opens the file and moves the frame
- **THEN** the note moves along

#### Scenario: Save and open grids
- **WHEN** the user saves a board with a frame that has a hidden grid of squares and a blue grid of 4 columns, starts a new board and opens the file
- **THEN** the frame has the same two grids, the squares hidden and the columns blue

#### Scenario: Save and open a frame in a frame
- **WHEN** the user saves a board with a frame in a frame, starts a new board, opens the file and moves the outer frame
- **THEN** the inner frame moves along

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

### Requirement: The drawing order in frames
What a frame holds SHALL lie in front of it. A new frame SHALL lie below everything beside it, and what
it holds SHALL be ordered with what is beside it, until the user orders the frame itself. From then on it
SHALL stand in the order as one thing with all it holds: what is beside it lies wholly behind or in front,
and what it holds is ordered among itself. What leaves an ordered frame SHALL lie directly in front of it,
and what comes in SHALL lie on top in there.

#### Scenario: Bring a frame to the front
- **WHEN** a filled rectangle beside a frame covers a part of the frame and of a note in it, and the user brings the frame to the front
- **THEN** the frame and the note cover the rectangle

#### Scenario: Drag out of an ordered frame
- **WHEN** a frame with a note was brought to the front of a rectangle and the user drags the note out so that it still covers a part of the frame
- **THEN** the note is seen in front of the frame

#### Scenario: Order an inner frame
- **WHEN** a filled rectangle and a frame that it covers are in the same frame, and the user brings the inner frame to the front
- **THEN** the inner frame covers the rectangle, and both are in front of the outer frame

### Requirement: Behind a frame
An object that is sent below all others SHALL lie behind the frames beside it. What lies behind a frame or its tab SHALL be
neither picked nor opened for writing nor erased nor stuck to through the frame; what sticks out SHALL be. A box or a
lasso SHALL pass over an object that frames hide wholly, and pick one of which some part can be seen, a group when
some part of it can be. What a frame holds is not behind it.

#### Scenario: Send an object behind a frame
- **WHEN** a filled rectangle half on a frame without being in it is sent to the back, and the user then clicks on the half the frame covers
- **THEN** only the half outside the frame is seen, and the click does not pick the rectangle

#### Scenario: A box over what a frame hides
- **WHEN** a frame that holds a note hides one rectangle and half of another, and the user drags a box around all of them and presses Delete
- **THEN** the note and the half hidden rectangle are gone, and the hidden one is still on the board

#### Scenario: A lasso over what a frame hides
- **WHEN** the user draws a loop with Alt held around the same objects
- **THEN** the note and the half hidden rectangle are selected, and the hidden one is not

#### Scenario: Write over what a frame hides
- **WHEN** a frame hides a note and a text, and the user clicks over the note with the note tool, types, and does the same over the text with the text tool
- **THEN** a new note and a new text are there, and the hidden ones are unchanged

#### Scenario: A note behind a tab
- **WHEN** a frame was brought to the front, its tab covers a small note, and the user clicks there and then erases there
- **THEN** the click picks the frame, and the note is still on the board

### Requirement: Frames that hold each other
When two people put frames into each other at the same moment, all frames of the circle SHALL stay on the
board, and the one with the lowest id SHALL count as being in none, the same for everybody, in files and
for a coding agent. It SHALL show its title.

#### Scenario: Two frames into each other at once
- **WHEN** Anna and Stefan are in a room with two frames, and at the same moment each puts one of them into the other
- **THEN** both boards show the same, one frame moves the other along, and the title of one is drawn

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

### Requirement: Scale a frame
Scaling a frame (see "What scaling changes" in `move-and-resize`) SHALL scale what it holds and its grids with it.

#### Scenario: Scale a frame with what it holds
- **WHEN** a frame with a grid of columns holds a rectangle and is scaled to 200%
- **THEN** the rectangle is twice as large, twice as far from the frame's corner and still in the frame, and the size, gutter and margin of the columns are twice as large

### Requirement: The fill of a frame
The fill of a frame SHALL be a colour, a gradient or None, white until it is changed. With None, or where a colour is see-through, what lies
behind the frame SHALL show, the board's grid too, which nothing in the frame SHALL snap to. Its grids SHALL be drawn over the fill. Another fill or outline
SHALL change nothing of what the frame holds.

#### Scenario: A dark frame
- **WHEN** a frame that holds a red rectangle is selected and the user gives it a black fill
- **THEN** the frame is black, the rectangle is as it was, and both move together

#### Scenario: A frame without a fill in a frame
- **WHEN** a frame lies in a light blue one and the user picks None as its fill
- **THEN** light blue shows in it, and its edge is still seen

### Requirement: The outline of a frame
A frame SHALL have a thin grey edge, one screen pixel wide at every zoom, until the colour, the width or the line style of its outline is changed. From then on it SHALL have an
outline as a shape has, which grows with the zoom, at first 1 wide and grey where nothing else was picked. Thin SHALL bring the thin edge
back. None SHALL count as the outline only while the frame has a fill; without one the frame SHALL be drawn with its line.

#### Scenario: The thin edge when zoomed in
- **WHEN** a new frame is on the board and the user zooms in to 400%
- **THEN** its edge is still one screen pixel wide

#### Scenario: A chosen outline grows with the zoom
- **WHEN** the user makes the outline of a frame 6 wide and zooms in to 400%
- **THEN** the outline is 24 screen pixels wide

#### Scenario: Two people take away both
- **WHEN** Anna and Stefan are in a room with a frame, and at once Anna picks None as its fill and Stefan None as its outline
- **THEN** both see the frame with its edge

### Requirement: Clicks in a frame with a fill
What a press does in a frame, and what lies behind it for a click, a box and a lasso, SHALL be the same with every fill and with None. A
press on a thick outline SHALL pick the frame.

#### Scenario: Drag in a dark frame
- **WHEN** a frame with a black fill holds two notes and the user drags a box around them that starts on an empty place in the frame
- **THEN** the two notes are selected and the frame is not

#### Scenario: Press on a thick outline
- **WHEN** a frame has an outline 24 wide and the user clicks 10 units outside its side
- **THEN** the frame is selected

### Requirement: The tab of a frame
The board SHALL draw the name of an outer frame in a tab: a box that stands on the outer side of the frame's upper edge at its left end, as high on
the screen at every zoom, as wide as the name needs, and with the name cut to the frame's width. Where not even one letter fits, there SHALL be no tab.

#### Scenario: A narrow frame
- **WHEN** a frame is too narrow for its name, and the user then zooms out until not one letter fits
- **THEN** the name ends in dots in a tab no wider than the frame, and then there is no tab

### Requirement: The colour of a frame's tab
The tab SHALL have the colour of the frame's outline once that is no thin edge any more, else that of its fill, and grey where the fill is white or None. Of a
gradient it SHALL be the first colour. The tab SHALL let nothing show through, a see-through colour SHALL look as it does on white, and the name SHALL be white on a dark colour and black on
others and where white could not be read.

#### Scenario: The tab takes the outline's colour
- **WHEN** a frame has a light blue fill, and the user then gives it a wide orange outline
- **THEN** its tab is light blue with a black name at first, and then orange with a white name, right on the outline

#### Scenario: A tab without a colour to take
- **WHEN** a frame has None as its fill, and another a light blue fill and None as its outline
- **THEN** the first has a grey tab and the second a light blue one, both with a black name

#### Scenario: A tab with a see-through colour
- **WHEN** a frame with a gradient that begins in a half see-through dark blue lies on a black rectangle
- **THEN** its tab is blue as on white, nothing black shows in it, and its name can be read

### Requirement: Hide the title of a frame
The title of an outer frame SHALL be hidden and shown again in the inspector (see "Frame details" in `inspector`), for everybody in the room, as one change
that can be undone. A frame whose title is hidden SHALL have no tab, and SHALL be picked at its edge. An inner frame SHALL keep the setting for when it is taken out.

#### Scenario: Hide a title and show it again
- **WHEN** a frame is selected, the user presses Hide title in the inspector, clicks where the tab was and then on the frame's edge, and presses Show title
- **THEN** the tab goes, the first click picks nothing, the second the frame, and the tab is back

#### Scenario: A hidden title in a room
- **WHEN** Anna and Stefan are in a room and Anna hides the title of a frame
- **THEN** Stefan's board shows no tab at it either

#### Scenario: Rename with a hidden title
- **WHEN** the title of the selected frame is hidden, the user presses Enter, and then writes "Login" into Name in the inspector and presses Enter
- **THEN** no field opened on the board, the frame is named "Login", and More has no Rename

#### Scenario: Out of the outer frame with a hidden title
- **WHEN** a frame whose title is hidden is in another one and the user drags it out
- **THEN** it still has no tab
