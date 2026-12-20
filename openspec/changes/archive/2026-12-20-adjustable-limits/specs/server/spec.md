## MODIFIED Requirements

### Requirement: Limits on a room's board
A room's board SHALL hold at most 20,000 objects, and one change SHALL hold at most 20,000
patches, unless the server was started with other numbers (see "Options for the board
limits"). The server SHALL refuse with status 413 a new room with more objects, a change with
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

## ADDED Requirements

### Requirement: Options for the board limits
The command-line option `--max-objects` SHALL set the most objects of a room's board, and
`--max-patches` the most patches of one change. Each SHALL take a whole number from 1 to
9,007,199,254,740,991; for any other value the server SHALL not start and SHALL say what the
option takes.

#### Scenario: A server with a smaller board
- **WHEN** the server was started with `--max-objects 100`, a room's board holds 99 objects, and a client sends a change that adds two
- **THEN** the server refuses it with status 413, and a change that adds one is taken

#### Scenario: A server with larger changes
- **WHEN** the server was started with `--max-patches 50000` and a client sends a change of 30,000 patches
- **THEN** the server takes it

#### Scenario: A value the server does not take
- **WHEN** the server is started with `--max-objects 0`, `--max-patches -5` or `--max-patches many`
- **THEN** it does not start and says that the option takes a whole number from 1

### Requirement: The welcome names the room's limits
The welcome a browser gets when it joins a room, and again after it connects again, SHALL name
the most objects of the room's board and the most patches of one change, as the server was
started with them.

#### Scenario: The limits in the welcome
- **WHEN** the server was started with `--max-objects 500 --max-patches 300` and a browser joins a room
- **THEN** its welcome names 500 objects and 300 patches
