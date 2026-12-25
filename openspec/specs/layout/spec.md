# layout Specification

## Purpose

Boxes that line up without careful aiming: selected objects can be aligned and spaced evenly, and
what is moved, resized or drawn snaps to the objects around it and to a grid.

## Requirements

### Requirement: Align
With at least two objects or groups selected, Align left (Alt+A), centre (Alt+H), right (Alt+D), top
(Alt+W), middle (Alt+V) and bottom (Alt+S) SHALL move each of them so that all have that edge or
middle of the box around them in common. A group SHALL move as one object. Locked objects SHALL stay
where they are. A connector with a stuck end SHALL follow what it sticks to and not be aligned
itself.

#### Scenario: Align left
- **WHEN** three rectangles with different left edges are selected and the user presses Alt+A
- **THEN** all three have the left edge of the leftmost one, and none moved up or down

#### Scenario: Align a group with a note
- **WHEN** a group of two rectangles and a note are selected and the user chooses Align top
- **THEN** the top of the group and of the note are level, and the two rectangles lie to each other as before

#### Scenario: Align hand-drawn circles
- **WHEN** two circles drawn with the pen are selected and the user presses Alt+A
- **THEN** the left edges of the boxes around them are the same

#### Scenario: Arrows follow
- **WHEN** two rectangles joined by an arrow are selected with the arrow, and the user chooses Align middle
- **THEN** the rectangles' middles are level, and the arrow still sticks to both

### Requirement: Keep the first in place
A switch, Keep first in place, SHALL be off at first and kept in the browser. While it is on and the
selected objects were picked one by one, Align SHALL leave the object or group picked first where it
is and bring the others to its edge or middle, and a thicker frame SHALL show which it is. Objects
selected at once, as with a box, a lasso or Ctrl+A, SHALL be aligned as with the switch off.
Distribute SHALL not follow it.

#### Scenario: Keep the first
- **WHEN** the switch is on, the user clicks one rectangle, Shift+clicks another and chooses Align centre
- **THEN** the first is where it was, and the middle of the other is in line with it

#### Scenario: The first shows
- **WHEN** two rectangles were picked one by one and the user switches Keep first in place on
- **THEN** the frame around the one picked first is thicker

#### Scenario: Selected at once
- **WHEN** the switch is on, the user presses Ctrl+A with two rectangles on the board and chooses Align centre
- **THEN** both move to the middle of the box around them

#### Scenario: The switch stays
- **WHEN** the user switches it on and reloads the page
- **THEN** it is on

### Requirement: Distribute
With at least three objects or groups selected, Distribute horizontally (Alt+Shift+H) and Distribute
vertically (Alt+Shift+V) SHALL move those between the outermost two so that all gaps are equal. What
Align says of groups, locked objects and connectors SHALL hold here too.

#### Scenario: Equal gaps
- **WHEN** three rectangles of different widths stand in a row with different gaps, and the user presses Alt+Shift+H
- **THEN** the two gaps are equal, and the outer rectangles are where they were

### Requirement: Snap to objects
While snapping to objects is on, an edge of what is moved, resized or drawn as a shape that comes
within 6 screen pixels of an edge of an object in view SHALL lie on it; a moved middle SHALL snap to
middles in the same way. A group SHALL count as one object, a pen stroke as the box around it.
Nothing SHALL snap to connectors or to strokes under 40 screen pixels wide or high; connectors moved
alone SHALL not snap to objects. A thin line SHALL show each edge and middle in common.

#### Scenario: Move beside another
- **WHEN** the user drags a rectangle so that its left edge is 4 pixels from the left edge of another
- **THEN** the left edges are the same, and a line shows along both until the button is released

#### Scenario: Middles
- **WHEN** the user drags a small rectangle so that its middle is 3 pixels beside the middle of a wide one below it
- **THEN** their middles are in line

#### Scenario: Draw to the same height
- **WHEN** the user draws a rectangle beside another and lets go 4 pixels below the other's lower edge
- **THEN** the lower edges are level

#### Scenario: Resize to an edge
- **WHEN** the user drags the bottom right handle of a rectangle to 5 pixels short of the right edge of one below it
- **THEN** the right edges are in line

#### Scenario: Move a hand-drawn circle
- **WHEN** the user drags a circle drawn with the pen so that its left edge is 3 pixels from the left edge of a rectangle
- **THEN** the left edges are the same

#### Scenario: Line up with a hand-drawn circle
- **WHEN** the user drags a rectangle so that its left edge is 4 pixels from the left edge of a large circle drawn with the pen
- **THEN** the left edges are the same

#### Scenario: Handwriting does not pull
- **WHEN** the user drags a rectangle so that its left edge is 4 pixels from the left edge of a handwritten letter 20 pixels wide
- **THEN** it goes exactly as far as the pointer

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

### Requirement: The size of the grid
A menu beside the grid's button SHALL offer squares of 10, 20 and 40 canvas units; a new board SHALL
have 20. Choosing a size SHALL switch the grid on.

#### Scenario: Large squares
- **WHEN** the grid is off, the user chooses Large in the menu and draws a rectangle from (105, 195) to (215, 264)
- **THEN** the grid is on, and the rectangle's corners are at (120, 200) and (200, 280)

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

### Requirement: Snapping to objects is a choice of the browser
Whether things snap to objects SHALL be kept in the browser and hold for every board in it; it SHALL be
on at first. It SHALL NOT be saved in files or shared in a room.

#### Scenario: After a reload
- **WHEN** the user switches the grid off and snapping to objects off, and reloads the page
- **THEN** the grid is off, as it was on the board, and snapping to objects off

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
