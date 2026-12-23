## ADDED Requirements

### Requirement: Say what a drop will do
While files are dragged over the page, a line beside the pointer SHALL say what a drop does: that a picture is
added there, that a board file replaces the board, in a room for everyone, or that malzeit cannot open such a
file. Where the browser does not tell the kind of file, the line SHALL name what happens to a board file and to a
picture. While a board would be replaced, an edge SHALL show around the window. Both SHALL go with the drop and
when the files leave the window.

#### Scenario: Drag a picture over the board
- **WHEN** the user drags a PNG file over the board
- **THEN** the line says that the picture is added here, without an edge around the window

#### Scenario: Drag a board file over the board
- **WHEN** the board has a stroke and the user drags a `.malzeit` file over it and out of the window again
- **THEN** the line says that a board file replaces this board and the edge shows, and both are gone afterwards

#### Scenario: Drag a board file in a room
- **WHEN** the user is in a room and drags a `.malzeit` file over the board
- **THEN** the line says that a board file replaces the board for everyone in the room
