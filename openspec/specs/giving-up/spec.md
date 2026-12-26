# giving-up Specification

## Purpose

What Escape does, wherever one is in the page. The rule and the order for the whole of malzeit stand here, and the other
specs point to them; and "never mind" during a drag, when Escape takes back what the hand has begun, whichever tool it holds.

## Requirements

### Requirement: Escape gives up a drag
Escape while a drag on the board is going on SHALL give it up, whatever the tool: the board, the selection and the view SHALL be
as they were when the button went down. This SHALL hold wherever the focus is and whichever other keys are
held. The viewing page (see `page-layout`) SHALL take no notice of the key.

#### Scenario: Give up drawing
- **WHEN** the user draws a rectangle, a line, an arrow or a frame, presses Escape before letting go, moves on and lets go
- **THEN** the board is empty and the tool still active, and the next drag draws

#### Scenario: Give up placing a note
- **WHEN** the user presses on the board with the note or text tool, presses Escape and lets go
- **THEN** nothing opens for writing, and the board is empty

#### Scenario: Give up moving
- **WHEN** a note is selected, and the user drags a rectangle with an arrow stuck to it and presses Escape before letting go
- **THEN** the rectangle and the arrow are where they were, and the note is selected again

#### Scenario: Give up reshaping
- **WHEN** the user drags a corner of a rectangle, the end, a control point or the text of a line, a segment of an elbow, the side of a text or a corner of a polygon, and presses Escape
- **THEN** the object is as it was before the drag

#### Scenario: Give up selecting
- **WHEN** a rectangle is selected, and the user draws a box or a lasso around a note and presses Escape before letting go
- **THEN** only the rectangle is selected

#### Scenario: Give up an arrow from a connect dot
- **WHEN** the user drags from a connect dot of a rectangle to another rectangle and presses Escape before letting go
- **THEN** there is no arrow, no menu opens, and the first rectangle is selected

#### Scenario: Give up beside the source editor
- **WHEN** the source editor of a diagram is open with the focus in it, and the user drags the diagram and presses Escape before letting go
- **THEN** the diagram is where it was, and the editor is still open

### Requirement: After a drag was given up
Until the button is up, moving on and letting go SHALL do nothing, and neither SHALL Escape while it stays down. The active tool SHALL
stay, also when the user does not keep it, and the next press SHALL start anew. What the press itself ended, such as writing, SHALL stay
ended, with its text kept.

#### Scenario: Hold Escape down
- **WHEN** the user gives up moving a selected rectangle and keeps Escape pressed while letting go
- **THEN** the rectangle is still selected, and the next press of Escape selects nothing

#### Scenario: Give up after writing
- **WHEN** the user opens a note with Select, types "API", drags a rectangle with the note still open and presses Escape before letting go
- **THEN** the note says "API" and is closed, and the rectangle is where it was

### Requirement: Giving up with the pen and the eraser
A pen stroke that is given up SHALL be dropped, and Recognise shapes SHALL NOT act on it. The eraser SHALL bring back what the
drag has erased, in its place in the drawing order.

#### Scenario: Give up a stroke
- **WHEN** Recognise shapes is on, and the user draws a straight stroke and presses Escape before letting go
- **THEN** the board is empty

#### Scenario: Give up erasing
- **WHEN** the user drags the eraser over two of three strokes and presses Escape before letting go
- **THEN** all three strokes are on the board in their order

### Requirement: Giving up leaves no trace
A drag that was given up SHALL NOT be a step in the history, SHALL keep what could be redone, and SHALL NOT count as a change to the
board.

#### Scenario: No step for a drag given up
- **WHEN** the user draws two rectangles, undoes the second, moves the first and presses Escape before letting go
- **THEN** redo brings the second rectangle back, and two undos empty the board

### Requirement: Giving up moving the view
Escape while the view is moved with the middle button or with Space SHALL put the view back to where it was at the press. When the
user zoomed during a drag, giving that up SHALL put the zoom back too.

#### Scenario: Give up panning
- **WHEN** the user drags with the middle button, presses Escape, moves on and lets go
- **THEN** the view is where it was before the drag

#### Scenario: Give up panning in Zen Mode
- **WHEN** the user pans in Zen Mode with the middle button, or with the left after `K`, presses Escape before letting go, lets go and presses Escape again
- **THEN** the view goes back and Zen Mode stays on, and the second Escape leaves it

#### Scenario: Give up a drag with zooming
- **WHEN** the user draws a rectangle, turns the wheel meanwhile and presses Escape before letting go
- **THEN** the board is empty, and the view and the zoom are as before the drag

### Requirement: Giving up in a room
The others in a room SHALL see a drag that is given up go back at once. What they changed during it SHALL stay, also on the objects
that were dragged.

#### Scenario: The others see it go back
- **WHEN** Anna sees Stefan move a rectangle and erase a line, and he gives each of the drags up
- **THEN** the rectangle is back in its place and the line back on the board for Anna, while he still holds the button

#### Scenario: Changes of others stay
- **WHEN** Stefan drags a rectangle, Anna makes it blue and adds a note, and Stefan presses Escape before letting go
- **THEN** on both boards the rectangle is blue and where it was, and the note is there

### Requirement: Giving up a drag on the overview map
Escape during a drag on the overview map (see `overview-map`) SHALL put the view back to where it was at the press, and leave the overview map open and the selection as it is. Until the
button is up, moving on SHALL do nothing.

#### Scenario: Give up a drag on the overview map
- **WHEN** a note is selected, and the user drags on the overview map, presses Escape, moves on and lets go
- **THEN** the view is where it was before the press, the map still shows, and the note is still selected

### Requirement: Escape is always safe
Each press of Escape SHALL end the innermost thing going on. It SHALL NOT change or lose anything finished; what is not
finished, such as a stroke being drawn, a polygon without its last corner or a half-typed number, it MAY drop. Pressed often enough, it SHALL
always lead back to the plain board: the controls show, Select is active, and nothing is selected, open or being written. Settings,
such as the tool selection lock, a pinned quick bar or the view, SHALL stay, and notices go by themselves.

#### Scenario: Lost in the page
- **WHEN** any tool is active, or something is being drawn, written, cropped or edited, or a menu, popover or dialog is open, or Zen Mode is on, with the tool selection lock on or off, and the user presses Escape until nothing changes any more
- **THEN** the board is as it was, Select is active and nothing is selected, and the lock is as it was

### Requirement: The order in which things end
Each press of Escape SHALL end the first of these that there is:

1. a drag, or something else unfinished, such as a polygon;
2. what is open, the topmost first: a dialog, menu, popover, editor or field, or the words offered for an arrow, and
   last the search;
3. Zen Mode, with the laser pointer on or off (see `laser-pointer`);
4. being inside a group, then the selection;
5. the active tool (see "Escape picks Select" in `tool-selection`);
6. following a person (see `presence`).

#### Scenario: One thing with each press
- **WHEN** the shape tool is active with the menu open, or the Grids popover of a selected frame is open, or the keyboard shortcuts are open over a palette, and the user presses Escape twice
- **THEN** the first press closes the menu, the popover or the dialog and nothing else, and the second picks Select, clears the selection or closes the palette

#### Scenario: Zen Mode before the tool
- **WHEN** the pen is active in Zen Mode and the user presses Escape twice
- **THEN** the first press leaves Zen Mode with the pen still active, and the second picks Select

### Requirement: One press, however long
Escape held down SHALL count as one press, whatever it ended.

#### Scenario: Escape held down
- **WHEN** the shape tool is active with the menu open, and the user holds Escape down
- **THEN** the menu closes and the shape tool stays active until Escape is pressed again

### Requirement: Where Escape does not lead back
The dialog "This room uses a newer malzeit" (see `rooms`) SHALL be the one exception: Escape SHALL do nothing there, as there is no board to
go back to before the page is reloaded.

#### Scenario: The one exception
- **WHEN** the page says that the room uses a newer malzeit and the user presses Escape
- **THEN** the dialog stays open

### Requirement: Escape and the search
Escape SHALL close the search (see `board-search`) with its present hit selected, after everything else that is open or unfinished on the board. With the cursor in the field of the search it SHALL close it at once.

#### Scenario: Escape ends what is unfinished first
- **WHEN** the search is open and the user writes in a note and presses Escape, and then sets two corners of a polygon and presses Escape twice
- **THEN** the first press ends the writing, the second drops the polygon, and the third closes the search

### Requirement: Giving up a drag in the hierarchy
Escape during a drag in the hierarchy (see `hierarchy`) SHALL end the drag without a change, and SHALL leave the panel open and the selection as it was.

#### Scenario: Escape while a row is dragged
- **WHEN** the user drags the row of a note over a frame, presses Escape and releases the button
- **THEN** the board and the selection are as before, and the hierarchy panel is open
