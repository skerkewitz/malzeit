## MODIFIED Requirements

### Requirement: A limit on the number of rooms
The server SHALL hold at most 100 rooms at a time; the command-line option `--max-rooms` SHALL
set another number. When a room is asked for at the limit, the server SHALL remove one room
with nobody in it, as "Which room gives way" says, and make the new one. When no room may be
removed, the server SHALL refuse the new room with status 503 and a message that says so, and
SHALL go on serving every room.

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
for one person's event stream, apart from its welcome, or more after a large welcome (see "A
slow line and a large board"). When more would wait, the server SHALL close that stream, drop what waited for
it, and go on serving everyone else. A stream the same person opens afterwards SHALL start
with the board as it is then; without one, the person SHALL leave the room as after closing
the page.

#### Scenario: A browser that stops reading
- **WHEN** Anna's browser stops reading its event stream, and Stefan goes on drawing until more than 8 MB of events wait for her
- **THEN** the server closes Anna's stream, and Stefan's stream goes on

#### Scenario: Connect again
- **WHEN** the server has closed Anna's stream, Stefan draws a rectangle, and Anna's browser opens a new stream
- **THEN** the new stream starts with a board that has the rectangle

#### Scenario: Never back
- **WHEN** the server has closed Anna's stream and her browser opens no new one
- **THEN** Stefan's stream says that Anna left

## ADDED Requirements

### Requirement: Which room gives way
A room nobody has joined yet SHALL NOT give way to a new room in the first 60 seconds after it
was made. Of the rooms with nobody in it that may give way, the server SHALL first remove a
room nobody ever joined, the one made first, and only when there is none the room that has
been empty longest. The server SHALL hold at most 10 rooms nobody has joined yet: a new room
beyond them SHALL take the place of one of them, as above, or be refused with status 503.

#### Scenario: A room just shared stays for its maker
- **WHEN** a server started with `--max-rooms 2` holds a room with someone in it and a room made 10 seconds ago that nobody has joined yet, and a third room is asked for
- **THEN** the server refuses it with status 503, and the maker of the second room joins it with its board

#### Scenario: After the minute
- **WHEN** a server started with `--max-rooms 2` holds a room with someone in it and a room made 61 seconds ago that nobody has joined, and a third room is asked for
- **THEN** the third room is made, and the room nobody joined is gone

#### Scenario: Rooms nobody joined go before used rooms
- **WHEN** a server at its limit holds a room everyone left an hour ago and a room made five minutes ago that nobody joined, and a new room is asked for
- **THEN** the room nobody joined is gone, and the room left an hour ago is there with its board

#### Scenario: A loop of new rooms
- **WHEN** a server at its limit holds only rooms that people used and left, and a client asks for new rooms in a loop without joining any
- **THEN** the first 10 new rooms take the places of the 10 rooms empty longest, the next ones are refused with status 503, and after a minute each new room takes the place of the oldest room of the loop, so that every other used room is there

#### Scenario: Ten rooms nobody joined
- **WHEN** a server far from its limit holds 10 rooms made in the last minute that nobody has joined, and another room is asked for
- **THEN** the server refuses it with status 503, and once someone joins one of the 10, the next room is made

### Requirement: A slow line and a large board
While an event stream is still taking its welcome, and afterwards until no more than 8 MB of
events wait for it, the most that may wait for it SHALL be the larger of 8 MB and the size of
the welcome.

#### Scenario: A slow line and a large board
- **WHEN** Anna joins a room whose welcome is 15 MB over a slow line, and while it is still being written to her, 10 MB of changes are made in the room
- **THEN** her stream stays open, and after the welcome she gets every change in order

#### Scenario: Behind after the welcome
- **WHEN** Anna has taken a welcome of 15 MB while 10 MB of changes waited, and her browser stops reading before fewer than 8 MB wait for her, and more changes are made until more than 15 MB wait
- **THEN** the server closes her stream
