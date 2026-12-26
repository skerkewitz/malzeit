# board-files Delta

## ADDED Requirements

### Requirement: Description and tags in a file
A file SHALL hold the board's description and tags in one line before all objects, as plain text that names both, so that a text
search over a folder of files finds the line and it can be understood by itself. Files are written in format version 21 or higher from then
on. A file whose description or tag is longer than a board takes SHALL NOT open.

#### Scenario: The description comes back
- **WHEN** the user saves a board described as "How login works" with the tag "API", starts a new board and opens the file
- **THEN** the board has the same description and tag

#### Scenario: Search the files
- **WHEN** somebody searches the lines of the saved file for "login"
- **THEN** the line found is the fourth of the file and holds the whole description and all tags

### Requirement: Description and tags of an opened file
Opening a file SHALL bring its description and tags in place of those before, also in a room. A file without them, such as one of
an older malzeit, SHALL open without; the next save asks for the description. A board with a description or a tag SHALL NOT count as
empty when another is about to take its place.

#### Scenario: An old board has no description
- **WHEN** the board has a description and the user opens a file saved by malzeit 0.7.0, then presses Ctrl+S
- **THEN** the board has the objects of the file and no description, and the dialog asks for one

#### Scenario: Only a description to lose
- **WHEN** the user describes an empty board and opens a file
- **THEN** malzeit asks whether to replace the unsaved changes

## MODIFIED Requirements

### Requirement: Save to a file
Ctrl+S (Command+S on macOS) and Save in the menu (see `page-layout`) SHALL download the board as
a `.malzeit` file, also while a text or note is open, which is finished first. When the board has no description,
malzeit SHALL ask for one first (see `board-description`). The browser's own save-page action SHALL NOT run. Saving SHALL NOT change the
board, the view or the history otherwise.

#### Scenario: Save with the key
- **WHEN** the board has a rectangle and a note and the user presses Ctrl+S
- **THEN** a `.malzeit` file is downloaded that holds the rectangle and the note

#### Scenario: Save while writing
- **WHEN** the user is writing "API" in a new note and presses Ctrl+S
- **THEN** the note is finished, and the file holds it with the text "API"

### Requirement: Start a new board
New board in the menu (see `page-layout`) SHALL replace the board with an empty one, outside a
room. When the board is not empty, malzeit SHALL first ask whether to start a new board, saying
that what is not saved to a file is lost, and SHALL start it only if the user agrees. The new
board SHALL have no name, no description and no tags, a new undo history, no unsaved changes, and the view at 100% with the
board's origin at the top left; the browser SHALL keep it in place of the old one.

#### Scenario: Start over
- **WHEN** the board has two notes and the name "architecture", and the user clicks "New board" and agrees
- **THEN** the board is empty, Ctrl+Z brings nothing back, and the next save is named after the date and time

#### Scenario: Cancel
- **WHEN** the board has a stroke and the user clicks "New board" and cancels the question
- **THEN** the stroke is still on the board

#### Scenario: After a reload
- **WHEN** the user starts a new board and reloads the page
- **THEN** the board is empty

#### Scenario: An empty board
- **WHEN** the board is empty and the user clicks "New board"
- **THEN** no question is asked

### Requirement: A line for each object
A `.malzeit` file SHALL have a line of its own for the format version, for the description and the tags, for the grid, for the palette, for each object and
for each picture, and SHALL end with a line break. A change of one object SHALL change only the line of that object, and
an object added on top SHALL only add a line. What malzeit puts on the clipboard, keeps in the browser and sends to a
room SHALL NOT be laid out in lines.

#### Scenario: Move one box
- **WHEN** the user saves a board with a stroke, a rectangle and a note, moves the rectangle and saves again
- **THEN** the two files differ in one line, that of the rectangle

#### Scenario: Add an object
- **WHEN** the user saves a board with a rectangle, draws a second one and saves again
- **THEN** the second file has one line more, and all lines of the first
