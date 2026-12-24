## ADDED Requirements

### Requirement: Widths of texts in a file
A file SHALL hold the width of each text that has one, and so SHALL the clipboard, what the browser keeps, and a room.
Texts in files saved before format version 19 SHALL have none and look as they did. A malzeit that knows no higher
version than 18 SHALL refuse the file, as any file of a newer malzeit.

#### Scenario: A width comes back
- **WHEN** the user gives a text a width, saves the board, starts a new board and opens the file
- **THEN** the text has the same width and the same lines

#### Scenario: A width in a room
- **WHEN** Anna and Stefan are in a room and Anna drags the side of a text
- **THEN** Stefan's board shows the text with the same width
