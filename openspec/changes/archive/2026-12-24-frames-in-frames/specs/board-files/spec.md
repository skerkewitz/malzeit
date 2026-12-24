## ADDED Requirements

### Requirement: Overlapping frames of older malzeit
In a board saved before format version 19, frames SHALL stay apart where they lie on each other, and everything
SHALL be drawn in the order it had.

#### Scenario: An old board with a frame on a frame
- **WHEN** the user opens a file of format version 18 with a small frame on a large one, a rectangle behind a note in the small one, and moves the large frame
- **THEN** the board looks as it did, and the small frame stays where it was
