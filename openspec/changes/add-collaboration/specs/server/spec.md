# Spec Delta

## ADDED Requirements

### Requirement: Rooms in memory
The server SHALL keep each room, its board and the people in it in memory for as long as it
runs, also while nobody is in the room, and SHALL keep nothing about rooms on disk. When the
server stops, all rooms SHALL be gone.

#### Scenario: Empty room
- **WHEN** everyone leaves a room and someone opens its link an hour later while the server still runs
- **THEN** the room is there with its board

#### Scenario: Restart
- **WHEN** the server stops and starts again
- **THEN** no room link from before leads to a room

### Requirement: Serve room links
The server SHALL answer a room link with the app's page, so that the app can join the room;
whether the room exists SHALL be the app's question to the server, not a status of the page.

#### Scenario: Open a room link
- **WHEN** a browser opens a room link
- **THEN** it receives the app's page

### Requirement: Room messages are checked
The server SHALL refuse a message about a room that is not valid JSON of a kind it knows, that
is larger than its limit, or that names a room that does not exist, with an error status, and
SHALL go on serving every room. A room's board SHALL NOT grow beyond a size limit that is well
above what a drawn board needs.

#### Scenario: Broken message
- **WHEN** a client sends a message to a room that is not JSON
- **THEN** the server answers with an error status and the room's board is unchanged
