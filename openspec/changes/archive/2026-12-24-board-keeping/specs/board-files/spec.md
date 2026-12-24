## ADDED Requirements

### Requirement: Kinds of dragged files
Of every kind that is neither a board file nor a picture malzeit takes (see `images`), the line SHALL say that
malzeit cannot open it. Only where the browser does not tell the kind, or a board file can have it, as JSON, SHALL
the line name what happens to a board file and to a picture. A file with an ending the browser does not know, such as
`.malzeit`, SHALL count as a board file. Of several files without a picture, the first SHALL decide, as a drop opens that one.

#### Scenario: Drag a document over the board
- **WHEN** the user drags a `.txt` file over the board
- **THEN** the line says that malzeit cannot open this kind of file, without an edge around the window

#### Scenario: Drag a file that may be a board
- **WHEN** the board has a stroke and the user drags a `.json` file over it
- **THEN** the line says that a board file replaces this board and that a picture is added to it

## MODIFIED Requirements

### Requirement: Open a file in a room
In a room, opening a file SHALL always ask first whether to replace the board for everyone in
the room, also when the board has no unsaved changes; on agreement, the file's objects SHALL
replace the room's board on every board in the room. Saving in a room SHALL work as outside a
room and SHALL change nothing for the others. Whoever opened the file SHALL have no unsaved
changes until the board changes again, by them or by someone else; for the others the board
changed.

#### Scenario: Replace for everyone
- **WHEN** Anna and Stefan are in a room with a stroke, and Anna opens a file with two notes and agrees
- **THEN** both boards have the two notes and no stroke

#### Scenario: Cancel in a room
- **WHEN** Anna opens a file in a room and cancels the question
- **THEN** the room's board is unchanged on both boards

#### Scenario: Unsaved for the others only
- **WHEN** Anna and Stefan are in a room, and Anna opens `architecture.malzeit` and agrees
- **THEN** Anna's page title shows "architecture" without the unsaved mark, Stefan's has the mark, and Anna's gets it when Stefan draws a stroke

### Requirement: Say what a drop will do
While files are dragged over the page, a line beside the pointer SHALL say what a drop does: that a picture is
added there, that a board file replaces the board, in a room for everyone, or that malzeit cannot open such a
file. Which kinds get which line is in "Kinds of dragged files". While a board would be replaced, an edge SHALL
show around the window. Both SHALL go with the drop and when the files leave the window.

#### Scenario: Drag a picture over the board
- **WHEN** the user drags a PNG file over the board
- **THEN** the line says that the picture is added here, without an edge around the window

#### Scenario: Drag a board file over the board
- **WHEN** the board has a stroke and the user drags a `.malzeit` file over it and out of the window again
- **THEN** the line says that a board file replaces this board and the edge shows, and both are gone afterwards

#### Scenario: Drag a board file in a room
- **WHEN** the user is in a room and drags a `.malzeit` file over the board
- **THEN** the line says that a board file replaces the board for everyone in the room
