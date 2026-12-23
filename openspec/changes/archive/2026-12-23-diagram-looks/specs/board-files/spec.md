# board-files Delta

## ADDED Requirements

### Requirement: Looks of diagrams in a file
From format version 18 a file SHALL hold the look of a diagram that is not Plain. Diagrams in files saved before it
have none and SHALL open as Plain, unchanged. A malzeit that knows no higher version than 17 SHALL refuse the file,
as any file of a newer malzeit.

#### Scenario: Save and open looks
- **WHEN** the user saves a board with a diagram in each look, starts a new board and opens the file
- **THEN** each diagram has its look and its size again
