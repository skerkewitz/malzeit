## ADDED Requirements

### Requirement: Ends at their place in a file
A file SHALL hold which ends of connectors are drawn at their place, and so SHALL the clipboard, what the browser keeps, and
a room. In files saved before format version 19 every stuck end SHALL stop at the outline, as it did.

#### Scenario: An arrow into a picture comes back
- **WHEN** the user draws an arrow to its place inside a rectangle, saves the board and opens the file again
- **THEN** the arrow is drawn to that place
