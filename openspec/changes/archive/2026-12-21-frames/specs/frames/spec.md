# frames Specification

## Purpose

Areas with a name that keep a large board in order: what lies in a frame belongs to it and goes
along with it.

## ADDED Requirements

### Requirement: Draw a frame
With the frame tool, a drag SHALL add a frame with the area it covered. The frame SHALL be named
"Frame 1", or with the next free number, and take in every object and group whose middle is in it and
that is in no other frame. It SHALL be selected, and Select SHALL be the active tool. A drag shorter
than 3 screen pixels SHALL add nothing.

#### Scenario: A frame around two rectangles
- **WHEN** the board has two rectangles beside each other and one far away, and the user presses F and drags around the two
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

### Requirement: The grid of a frame
Each frame SHALL have a grid of its own, or none, chosen in the quick bar or the inspector: 10, 20 or 40
units, counted from its top left corner and the same for everybody. Inside the frame it SHALL take the
place of the board's grid, on the screen and for what snaps there. A new frame SHALL have the grid the
board has then. Frames themselves SHALL snap to the board's grid. A change SHALL be one change that can
be undone.

#### Scenario: Two frames, two grids
- **WHEN** the board's grid is off, one frame has large squares and another has none
- **THEN** the grid shows in the first only, and a rectangle drawn there has its corners on it, counted from the frame's corner

#### Scenario: No grid in a frame
- **WHEN** the board's grid is on, the user chooses No grid for a frame and drags a note in it with snapping to objects off
- **THEN** no grid shows in the frame, and the note goes exactly as far as the pointer

#### Scenario: A new frame takes the board's grid
- **WHEN** the board's grid is on with large squares and the user draws a frame
- **THEN** the frame has a grid with large squares

### Requirement: Frames in files
Frames, their names and grids and what they hold SHALL be saved in the board's file and kept with the
board in the browser.

#### Scenario: Save and open a frame
- **WHEN** the user saves a board with a frame that holds a note, starts a new board, opens the file and moves the frame
- **THEN** the note moves along
