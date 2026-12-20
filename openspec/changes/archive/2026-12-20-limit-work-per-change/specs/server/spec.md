## MODIFIED Requirements

### Requirement: Room messages are checked
The server SHALL refuse a message about a room that is not valid JSON of a kind it knows, that
is larger than its limit, or that names a room that does not exist, with an error status, and
SHALL go on serving every room. It SHALL refuse with status 400 a message that holds a whole
number larger than 9,007,199,254,740,991 or smaller than -9,007,199,254,740,991, which a
browser cannot hold exactly. A room's board SHALL NOT grow beyond a size limit that is well
above what a drawn board needs.

#### Scenario: Broken message
- **WHEN** a client sends a message to a room that is not JSON
- **THEN** the server answers with an error status and the room's board is unchanged

#### Scenario: A number of hundreds of digits
- **WHEN** a client sends a change that sets a note's x to a whole number of 300 digits
- **THEN** the server refuses it with status 400, and no one in the room receives the change

## ADDED Requirements

### Requirement: Limits on a room's board
A room's board SHALL hold at most 20,000 objects, and one change SHALL hold at most 20,000
patches. The server SHALL refuse with status 413 a new room with more objects, a change with
more patches, and a change after which the board would hold more objects; of a refused change
it SHALL apply nothing, and it SHALL go on serving the room.

#### Scenario: A change too large
- **WHEN** a client sends a change of 20,001 patches
- **THEN** the server refuses it with status 413, and the room's board is unchanged

#### Scenario: A full board
- **WHEN** a room's board holds 19,999 objects and a client sends a change that adds two
- **THEN** the server refuses it with status 413, and the board still holds 19,999 objects

#### Scenario: A new room too large
- **WHEN** someone shares a board of 20,001 objects
- **THEN** the server refuses the new room with status 413

### Requirement: The work of a change
The time the server takes to apply a change SHALL grow with the number of its patches, not with
the number of objects on the board.

#### Scenario: Deleting everything at once
- **WHEN** a room's board holds 8,000 objects and a client sends one change that removes all of them, the last one first
- **THEN** the server applies it in well under a second, and the board is empty
