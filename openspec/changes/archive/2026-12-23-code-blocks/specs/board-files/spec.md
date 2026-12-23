## ADDED Requirements

### Requirement: Long lines of code in a file
A file SHALL hold that long lines of code are cut off, and so SHALL the clipboard, what the browser keeps, and
a room. In files saved before format version 18 they SHALL wrap.

#### Scenario: Cut off lines come back
- **WHEN** the user picks Cut off for a note with a code block, saves the board and opens the file again
- **THEN** the note's long lines of code are cut off
