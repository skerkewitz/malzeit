## ADDED Requirements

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
An object that is sent below all others SHALL lie behind the frames beside it. What lies behind a frame SHALL be
neither picked nor erased nor stuck to through the frame; what sticks out SHALL be.

#### Scenario: Send an object behind a frame
- **WHEN** a filled rectangle half on a frame without being in it is sent to the back, and the user then clicks on the half the frame covers
- **THEN** only the half outside the frame is seen, and the click does not pick the rectangle

### Requirement: Frames that hold each other
When two people put frames into each other at the same moment, all frames of the circle SHALL stay on the
board, and the one with the lowest id SHALL count as being in none, the same for everybody, in files and
for a coding agent. It SHALL show its title.

#### Scenario: Two frames into each other at once
- **WHEN** Anna and Stefan are in a room with two frames, and at the same moment each puts one of them into the other
- **THEN** both boards show the same, one frame moves the other along, and the title of one is drawn

## MODIFIED Requirements

### Requirement: Draw a frame
With the frame tool, a drag SHALL add a frame with the area it covered. The frame SHALL be named
"Frame 1", or with the next free number, and take in every object, group and smaller frame whose middle is
in it and that is in the same frame as the new one, or like it in none. Which tool is active then, and whether the frame is selected, is in
"Back to Select after use" and "Keep the tool" in `tool-selection`. A drag shorter
than 3 screen pixels SHALL add nothing.

#### Scenario: A frame around two rectangles
- **WHEN** Keep the tool is off, the board has two rectangles beside each other and one far away, and the user presses F and drags around the two
- **THEN** a frame named "Frame 1" is there and selected with the Select tool, and it holds the two rectangles

#### Scenario: The next name
- **WHEN** the board has a frame named "Frame 1" and the user draws another
- **THEN** it is named "Frame 2"

#### Scenario: Draw a frame around a frame
- **WHEN** a frame holds a note, the user draws a larger frame around it and moves the larger one
- **THEN** the smaller frame and the note move along

### Requirement: How a frame looks
A frame SHALL be a white area with a thin grey edge and its name above its top left corner, as large
on the screen at every zoom and cut to the frame's width. The board SHALL NOT draw the title of an inner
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
A press on a frame's title, where one is drawn, or edge SHALL pick the frame; inside it, clicks and drags SHALL do what they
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
A double-click on a frame's title, Enter with one frame selected, and Rename in More SHALL open the
name for writing where it stands. Enter, Escape and a click elsewhere SHALL finish it. An empty name
SHALL leave the one it had. The inspector SHALL show the name of the one selected frame to edit, also of
an inner frame, for which Enter and More SHALL NOT offer it, since the board does not draw it.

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
