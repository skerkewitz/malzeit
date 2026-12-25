# board-files Delta

## ADDED Requirements

### Requirement: A line for each object
A `.malzeit` file SHALL have a line of its own for the format version, for the grid, for the palette, for each object and
for each picture, and SHALL end with a line break. A change of one object SHALL change only the line of that object, and
an object added on top SHALL only add a line. What malzeit puts on the clipboard, keeps in the browser and sends to a
room SHALL NOT be laid out in lines.

#### Scenario: Move one box
- **WHEN** the user saves a board with a stroke, a rectangle and a note, moves the rectangle and saves again
- **THEN** the two files differ in one line, that of the rectangle

#### Scenario: Add an object
- **WHEN** the user saves a board with a rectangle, draws a second one and saves again
- **THEN** the second file has one line more, and all lines of the first

### Requirement: The same board gives the same file
The properties of an object SHALL always be written in the same order, whatever was done to the object before. A board
that is opened from a file this malzeit wrote and saved without a change SHALL give the same file.

#### Scenario: Take a change back
- **WHEN** the user saves a board with a filled rectangle, takes the fill away, undoes that and saves again
- **THEN** both files are the same

#### Scenario: Save an opened board
- **WHEN** the user opens a saved board and saves it without a change
- **THEN** the new file is the same as the opened one
