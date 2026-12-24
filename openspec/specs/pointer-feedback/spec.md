# pointer-feedback Specification

## Purpose

What the mouse pointer and the handles show before a press and during a drag, so that people see what will
happen before it does.

## Requirements

### Requirement: The pointer shows what a press would do
With Select or Lasso active, the pointer over the board SHALL show what a press or a drag there would do with the
keys that are held, and during a drag what it does. The pointer for moving SHALL show only where the objects
move as a whole. Pressing or releasing Shift or Ctrl (Command on macOS) SHALL change the pointer at once,
without a move of the mouse.

#### Scenario: Shift over an object
- **WHEN** the pointer rests on a filled rectangle that is not selected, and the user holds Shift, clicks and releases Shift
- **THEN** the pointer changes from moving to one with a plus, to one with a minus after the click, and back to moving

#### Scenario: The pointer on a locked object
- **WHEN** the user rests the pointer on a locked rectangle with Select active
- **THEN** the pointer shows a padlock

#### Scenario: The pointer while writing
- **WHEN** a note is open for writing and the user rests the pointer on another object and then on the empty board
- **THEN** the pointer shows that a drag moves that object, and then the normal arrow

### Requirement: The pointer on a connector
On the only selected connector the pointer SHALL be a crosshair on an end, an open hand on a control point, closed
while it is dragged, an arrow with a plus where a drag adds a control point, a two-way arrow across a segment of
an elbow that a drag moves, and one of its own on a text that slides along the line. On a connector with a
stuck end that is not selected it SHALL be a pointing hand.

#### Scenario: The parts of a connected arrow
- **WHEN** an arrow between two rectangles with one control point is selected and the user rests the pointer on its end, on that point and on its line
- **THEN** the pointer is a crosshair, then an open hand, then an arrow with a plus

#### Scenario: The line of a connected elbow
- **WHEN** a connected elbow is selected and the user rests the pointer on its vertical middle segment, away from the handle
- **THEN** the pointer is a two-way arrow from left to right

#### Scenario: The pointer on a text on the line
- **WHEN** the user rests the pointer on the text of a selected arrow
- **THEN** the pointer shows that the text slides, and not that the arrow moves

#### Scenario: A connected arrow that is not selected
- **WHEN** the user rests the pointer on an arrow between two rectangles that is not selected
- **THEN** the pointer is a pointing hand

### Requirement: The place a drag acts on is marked
The handle that a press would take SHALL show larger and filled while the pointer is on it and while it is
dragged. Where a drag of a connector's line would add a control point, a faint circle SHALL show on the line at
that place.

#### Scenario: The handle under the pointer
- **WHEN** a rectangle is selected and the user moves the pointer onto its bottom right handle and away again
- **THEN** that handle is filled with the colour of the selection while the pointer is on it, and white afterwards

#### Scenario: Where a new corner would go
- **WHEN** a connected arrow is selected and the user rests the pointer on its line, away from its handles
- **THEN** a faint circle shows on the line there, and is gone when the pointer leaves the line

### Requirement: The pointer of the Note tool
With the Note tool active, the pointer SHALL show a note where a click adds one, and the text cursor on a note
that a click opens.

#### Scenario: The pointer with the Note tool
- **WHEN** the Note tool is active and the user rests the pointer on an empty place and then on a note
- **THEN** the pointer shows a new note, and then the text cursor

### Requirement: The pointer of the Text tool
With the Text tool active, the pointer SHALL show the text cursor with a plus where a click starts a new
text, and the plain text cursor on a text that a click opens.

#### Scenario: The pointer with the Text tool
- **WHEN** the Text tool is active and the user rests the pointer on an empty place and then on a text
- **THEN** the pointer is the text cursor with a plus, and then the text cursor
