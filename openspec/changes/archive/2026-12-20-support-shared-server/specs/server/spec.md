# Spec Delta

## MODIFIED Requirements

### Requirement: Rooms in memory
The server SHALL keep each room, its board and the people in it in memory, and SHALL keep
nothing about rooms on disk. A room with someone in it SHALL stay for as long as the server
runs. A room with nobody in it SHALL stay until it expires (see "Empty rooms expire") or gives
way to a new room (see "A limit on the number of rooms"). When the server stops, all rooms
SHALL be gone.

#### Scenario: Empty room
- **WHEN** everyone leaves a room and someone opens its link an hour later while the server still runs
- **THEN** the room is there with its board

#### Scenario: Restart
- **WHEN** the server stops and starts again
- **THEN** no room link from before leads to a room

## ADDED Requirements

### Requirement: Empty rooms expire
The server SHALL remove a room, with its board and its pictures, once nobody has been in it
for 24 hours, counted from the moment the last person left, or from the moment the room was
made if nobody ever joined. The command-line option `--empty-room-hours` SHALL set another
time. A room with someone in it SHALL NOT expire. The link of a removed room SHALL lead to no
room.

#### Scenario: A day after the call
- **WHEN** everyone leaves a room and someone opens its link 25 hours later
- **THEN** the server answers that there is no such room

#### Scenario: Back in time
- **WHEN** everyone leaves a room, someone joins it again 23 hours later, leaves after an hour, and opens the link again 23 hours after that
- **THEN** the room is there with its board each time

#### Scenario: A room nobody joined
- **WHEN** a room is made and nobody joins it for 24 hours
- **THEN** the room is gone

#### Scenario: A long call
- **WHEN** two people stay in a room for 30 hours
- **THEN** the room is there the whole time

#### Scenario: Another time
- **WHEN** the server starts with `--empty-room-hours 2`, and everyone leaves a room
- **THEN** the room is there after one hour and gone after two

### Requirement: A limit on the number of rooms
The server SHALL hold at most 100 rooms at a time; the command-line option `--max-rooms` SHALL
set another number. When a room is asked for at the limit, the server SHALL remove the room
that has been empty longest and make the new one. When every room has someone in it, the
server SHALL refuse the new room with status 503 and a message that says so, and SHALL go on
serving every room.

#### Scenario: An empty room gives way
- **WHEN** a server started with `--max-rooms 2` holds a room everyone left and a room with someone in it, and a third room is asked for
- **THEN** the third room is made, the room everyone left is gone, and the room with someone in it goes on

#### Scenario: The longest empty room goes first
- **WHEN** a server at its limit holds a room everyone left an hour ago and a room everyone left a minute ago, and a new room is asked for
- **THEN** the room left an hour ago is gone, and the room left a minute ago is there

#### Scenario: Every room in use
- **WHEN** a server started with `--max-rooms 2` holds two rooms with someone in each, and a third room is asked for
- **THEN** the server refuses it with status 503, and both rooms go on

### Requirement: A stream that does not keep up is closed
The server SHALL hold at most 8 MB of events (8,388,608 characters of their JSON) that wait
for one person's event stream to take them, not counting the board the stream starts with.
When more would wait, the server SHALL close that stream, drop what waited for it, and go on
serving everyone else. A stream the same person opens afterwards SHALL start with the board as
it is then; without one, the person SHALL leave the room as after closing the page.

#### Scenario: A browser that stops reading
- **WHEN** Anna's browser stops reading its event stream, and Stefan goes on drawing until more than 8 MB of events wait for her
- **THEN** the server closes Anna's stream, and Stefan's stream goes on

#### Scenario: Connect again
- **WHEN** the server has closed Anna's stream, Stefan draws a rectangle, and Anna's browser opens a new stream
- **THEN** the new stream starts with a board that has the rectangle

#### Scenario: Never back
- **WHEN** the server has closed Anna's stream and her browser opens no new one
- **THEN** Stefan's stream says that Anna left
