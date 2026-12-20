## ADDED Requirements

### Requirement: A change the room refuses
When the server refuses a change of the user's, the change SHALL be taken back on the user's
board and a message SHALL say so. When it refuses the change because the room's board would be
too large, the message SHALL say that the board in the room is full.

#### Scenario: Pasting into a full board
- **WHEN** the room's board holds 19,900 objects and the user pastes 200 objects
- **THEN** a message says the board in the room is full, and the pasted objects are gone again
