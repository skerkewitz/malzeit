## ADDED Requirements

### Requirement: A board too large to share
When the server refuses a new room because the board is too large for a room (see the server's
"Limits on a room's board" and "Room messages are checked"), a message SHALL say that the board
is too large to share, and the board SHALL stay as it was, not shared.

#### Scenario: Sharing a board over the limit
- **WHEN** the board holds 25,000 objects and the user clicks Share
- **THEN** a message says the board is too large to share, and the address is not a room link
