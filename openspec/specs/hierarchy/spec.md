# hierarchy Specification

## Purpose

The board as a tree of its frames, groups and objects, so that people see what belongs to what on a large board, get to an object, and change where it belongs.

## Requirements

### Requirement: Open and close the hierarchy panel
A button SHALL open the hierarchy panel, and a button in the panel SHALL close it. There SHALL never be more than one. It SHALL be closed when the page opens. It SHALL be a part of the page and not of the
board: others in a room SHALL NOT see that it is open. Where the button and the panel are is in `page-layout`.

#### Scenario: Open and close
- **WHEN** the user opens the hierarchy panel with its button, closes it, opens it again and reloads the page
- **THEN** the button is gone while the panel is open and back after closing it, and the panel is closed after the reload

### Requirement: Docked or floating
A switch in the hierarchy panel SHALL make it docked or floating. It SHALL be docked in a new browser, and the browser SHALL remember the choice, and the place and height of the floating one.

#### Scenario: The floating panel after a reload
- **WHEN** the user opens the hierarchy panel, switches it to floating, moves it, closes it, reloads the page and opens it again
- **THEN** it is closed after the reload, and then opens floating at the place it was moved to

### Requirement: What the hierarchy shows
The hierarchy SHALL show every frame, group and object of the board once, under the frame or group it is in, what lies in front above what lies behind it. Frames and groups SHALL be folded at first. It SHALL
follow every change of the board, also of others in a room.

#### Scenario: A change by somebody else
- **WHEN** Anna and Stefan are in a room, Anna has the hierarchy open, and Stefan draws a rectangle in a frame that is unfolded there
- **THEN** Anna's hierarchy shows the rectangle in that frame

### Requirement: What a row shows
A row SHALL show the name of a frame, the first line of an object's text, or the type of an object without one, and the first eight characters of its ID below; the whole ID SHALL be in the
tooltip. A group SHALL show how many objects it has instead. A locked object SHALL have a lock.

#### Scenario: Frames in frames
- **WHEN** a frame "Payment" holds a frame "Refunds" with a note "Ask first" and a rectangle without a text, and the user unfolds both
- **THEN** "Refunds" is one level below "Payment", and "Ask first" and "Rectangle" are one level below that, each with its short ID

#### Scenario: A group and a locked object
- **WHEN** a board has a group of three shapes and a locked note
- **THEN** the group's row says that it has 3 objects, and the note's row has a lock

### Requirement: Loose objects beside frames
Where more than eight objects or groups without a frame between them are beside frames, on the board or in a frame, they SHALL show as one row with their number, folded at first.

#### Scenario: Many objects beside frames
- **WHEN** a board has 70 objects in no frame and two frames
- **THEN** the hierarchy has three rows, and unfolding the one for the 70 objects shows them

#### Scenario: A board without frames
- **WHEN** a board has 70 objects and no frame
- **THEN** the hierarchy shows 70 rows

### Requirement: The rows around stay in sight
While the list is scrolled, the unfolded rows that the topmost visible rows are in SHALL stay at the top, one for each level, up to half the height of the list, until the next row of their level pushes them out. A
click on one SHALL select it and scroll to its place, and a drop on it SHALL go into it.

#### Scenario: Scrolled inside a frame in a frame
- **WHEN** a frame is unfolded in an unfolded frame and the user scrolls so that both their rows are above the visible part
- **THEN** both show at the top of the list, the outer one first

#### Scenario: Click a row that stays
- **WHEN** the user clicks a frame that stays at the top
- **THEN** the frame is selected, and the list shows its row at its place

### Requirement: Select in the hierarchy
A click on a row SHALL select what it stands for, with the Select tool, and bring it into view where the docked panel does not cover it; when all of it is in view the view SHALL stay. Ctrl+click SHALL add it to the selection or take it out, and
Shift+click SHALL select the rows from the last one clicked, both without moving the view. Bringing something into view SHALL stop following a person (see `presence`).

#### Scenario: Click an object far away
- **WHEN** the user clicks the row of a note that is outside the window
- **THEN** the note is selected and in view

#### Scenario: Click an object in view
- **WHEN** the user clicks the row of a note that is in view
- **THEN** the note is selected and the view is as before

#### Scenario: Select several rows
- **WHEN** the user clicks a row, Shift+clicks the third below it, and Ctrl+clicks the second
- **THEN** the first, the third and the fourth of these rows are selected

### Requirement: The selection shows in the hierarchy
What is selected SHALL be marked in the hierarchy. When something else is selected on the board, or what is selected goes into another frame or group, the hierarchy SHALL unfold what it is in and scroll to it. It SHALL do
the same for an object that is selected again. Otherwise it SHALL stay as the user scrolled and folded it.

#### Scenario: Drag a selected object into another frame
- **WHEN** a selected shape is dragged on the board into another frame that is folded in the hierarchy
- **THEN** the hierarchy shows the shape marked in that frame

#### Scenario: Select the same object again
- **WHEN** the user selects a shape, scrolls the hierarchy away from it, clears the selection and selects the shape again
- **THEN** the hierarchy shows its row

### Requirement: Drag to another frame or group
Dragging a row onto a frame or group, or between the rows in it, SHALL put what it stands for into it; between the rows of the board it SHALL be in no frame. A selected row SHALL take all selected ones along. What goes into a group SHALL stay
where it is on the board. After the drop it SHALL be selected and in view.

#### Scenario: Into a group
- **WHEN** the user drags the row of a rectangle onto a group, and then clicks a member of the group on the board
- **THEN** the rectangle did not move, and it is selected with the group

### Requirement: Where it goes on the board
What is dragged into another frame in the hierarchy SHALL move
on the board so that it belongs there (see `frames`): not at all where its middle is in that frame already, else to the nearest free place in it, or over something else where there is none. What a dragged frame holds SHALL go along. What leaves every
frame SHALL go to a place beside them.

#### Scenario: Into another frame
- **WHEN** the user drags the row of a note onto a frame with a free place in it
- **THEN** the note lies in that frame and covers nothing, and it moves along when the frame is moved

#### Scenario: Out of all frames
- **WHEN** the user drags the row of a note from a frame to between two rows of the board
- **THEN** the note lies outside every frame, and stays when the frame is moved

### Requirement: Drag to another place in the order
What is dropped between two rows SHALL lie in the drawing order directly between what they stand for, and SHALL show there in the hierarchy. A frame that something goes behind, and a frame dropped in front of an object, SHALL count as ordered from
then on (see `frames`, "The drawing order in frames").

#### Scenario: In front of another object
- **WHEN** two filled shapes overlap and the user drags the row of the lower one above that of the other
- **THEN** it covers the other on the board

#### Scenario: Between two frames
- **WHEN** the user drags the row of an object between those of two frames
- **THEN** its row is between them, and on the board it lies behind the upper frame and in front of the lower one

### Requirement: What a drop will do
While a row is dragged, the hierarchy SHALL mark where it would go, and words at the pointer SHALL say what the drop does. Where it cannot go, they SHALL say why, and a drop there SHALL change nothing: a frame into itself, into what it holds, into one that is no larger, or into a
group; anything locked, or into a locked group; and into another frame a connector with an end stuck to something that does not go along.

#### Scenario: Into a frame
- **WHEN** the user drags the row of a note over a frame "Payment"
- **THEN** the frame's row is marked and the words say "Into Payment"

#### Scenario: A frame into itself
- **WHEN** the user drops the row of a frame on a frame that it holds
- **THEN** the words said that it cannot go into itself, and the board is as before

#### Scenario: A connected arrow
- **WHEN** an arrow is stuck to a shape and the user drops its row alone on another frame
- **THEN** the words said that it stays with what it connects, and the board is as before
