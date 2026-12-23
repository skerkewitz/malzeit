## ADDED Requirements

### Requirement: Fonts in a file
A file SHALL hold the font of its notes, shapes, connectors and texts by its name in malzeit and not the font itself,
and so SHALL the clipboard, what the browser keeps, and a room. Objects in files saved before format version 18
SHALL have none.

#### Scenario: A font comes back
- **WHEN** the user picks Handwritten for a note, saves the board and opens the file again
- **THEN** the note is in the handwritten font
