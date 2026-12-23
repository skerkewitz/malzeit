# board-files Delta

## ADDED Requirements

### Requirement: Further shapes in a file
A file with the further shapes of a flowchart SHALL open with the same shapes. Files are written in format
version 17 or higher from then on, so that a malzeit that cannot draw these shapes refuses the file as one of a
newer version.

#### Scenario: Further shapes come back
- **WHEN** the user saves a board with each of the eight further shapes and opens the file again
- **THEN** the board has the same shapes with the same text and fill
