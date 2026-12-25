## ADDED Requirements

### Requirement: The size of a request
The server SHALL take a request with a new room or with messages of up to 24 MB (25,165,824 bytes): a
board of 20 MB, the largest a room holds, and what a change that puts it in place of another board
needs besides. It SHALL refuse a larger one with status 413 after reading and dropping it, up to 100 MB, so that the
sender gets the answer. Of requests above 4 MB, the server SHALL read the JSON and apply it for one at
a time, and SHALL NOT hold up smaller requests for that long.

#### Scenario: A board close to the limit replaces another
- **WHEN** a room's board has 19 MB, and a client sends one change that removes all of it and adds another 19 MB
- **THEN** the server takes it, and everyone in the room gets it as one change

#### Scenario: A request above the limit
- **WHEN** a client sends 25 MB to a room
- **THEN** it gets the answer 413, and the room's board is unchanged

#### Scenario: Two large requests at once
- **WHEN** two clients send changes of 10 MB at the same time, and a third sends a small one
- **THEN** the two are applied one after the other, and the small one does not wait for both

### Requirement: A refusal says why for programs
When the server refuses a new room or a change for its size, the answer SHALL carry, besides the
status and the text for people, the header `Malzeit-Refusal` with one of these words:
`request-too-large` for a request above its limit, `too-many-patches`, `too-many-objects`, and
`board-too-large` for a board above 20 MB.

#### Scenario: Why a change is refused
- **WHEN** a client sends a change that adds one object too many, and then a request of 25 MB
- **THEN** both are refused with status 413, the first with `too-many-objects`, the second with `request-too-large`

### Requirement: Why there is no room for programs
When the server refuses a new room because it has no free one, the header `Malzeit-Refusal` SHALL be
`rooms-in-use` when every room the server can hold has someone in it, and `rooms-waiting` when a room
nobody has joined yet has to be joined or to grow a minute old before there is place for another (see
"Which room gives way").

#### Scenario: Why there is no room
- **WHEN** a server started with `--max-rooms 2` holds a room with someone in it and a room made just now that nobody has joined, a new room is asked for, someone joins the second room, and a new room is asked for again
- **THEN** both are refused with status 503, the first with `rooms-waiting`, the second with `rooms-in-use`

## MODIFIED Requirements

### Requirement: A stream that does not keep up is closed
The server SHALL hold at most 8 MB of events (8,388,608 characters of their JSON) that wait for one
person's event stream, not counting its welcome and the largest event, or more after a large welcome
(see "A slow line and a large board"). When more would wait, it SHALL close that stream, drop what
waited, and go on serving everyone else. A stream the same person opens afterwards SHALL start with the
board as it is then; without one, the person SHALL leave as after closing the page.

#### Scenario: A browser that stops reading
- **WHEN** Anna's browser stops reading its event stream, and Stefan goes on drawing until more than 8 MB of events wait for her besides the largest of them
- **THEN** the server closes Anna's stream, and Stefan's stream goes on

#### Scenario: Connect again
- **WHEN** the server has closed Anna's stream, Stefan draws a rectangle, and Anna's browser opens a new stream
- **THEN** the new stream starts with a board that has the rectangle

#### Scenario: Never back
- **WHEN** the server has closed Anna's stream and her browser opens no new one
- **THEN** Stefan's stream says that Anna left

#### Scenario: A change as large as a board
- **WHEN** Anna and Stefan are in a room, and Stefan sends a change of 19 MB
- **THEN** both get it on the streams they have open, and neither stream is closed

### Requirement: Limits on a room's board
A room's board SHALL hold at most 20,000 objects, and one change SHALL hold at most 40,000
patches, unless the server was started with other numbers (see "Options for the board
limits"). The server SHALL refuse with status 413 a new room with more objects, a change with
more patches, and a change after which the board would hold more objects; of a refused change
it SHALL apply nothing, and it SHALL go on serving the room.

#### Scenario: A change too large
- **WHEN** a client sends a change of 40,001 patches
- **THEN** the server refuses it with status 413, and the room's board is unchanged

#### Scenario: A full board
- **WHEN** a room's board holds 19,999 objects and a client sends a change that adds two
- **THEN** the server refuses it with status 413, and the board still holds 19,999 objects

#### Scenario: A new room too large
- **WHEN** someone shares a board of 20,001 objects
- **THEN** the server refuses the new room with status 413

#### Scenario: A full board in place of a full board
- **WHEN** a room's board holds 20,000 objects and a client sends one change that removes them all and adds 20,000 others
- **THEN** the server takes it, and the board holds the 20,000 new objects

### Requirement: A slow line and a large board
While an event stream is still taking its welcome, and afterwards until no more than 8 MB of
events wait for it, the most that may wait for it SHALL be at least the size of the
welcome. A line that takes the welcome, or a large change, slowly but steadily SHALL NOT be cut off for
the time that takes.

#### Scenario: A slow line and a large board
- **WHEN** Anna joins a room whose welcome is 15 MB over a slow line, and while it is still being written to her, 10 MB of changes are made in the room
- **THEN** her stream stays open, and after the welcome she gets every change in order

#### Scenario: Behind after the welcome
- **WHEN** Anna has taken a welcome of 15 MB while 10 MB of changes waited, and her browser stops reading before fewer than 8 MB wait for her, and more changes are made until more than 15 MB wait
- **THEN** the server closes her stream

#### Scenario: Longer than the timeout
- **WHEN** Anna's line takes 12 MB of welcome steadily, and needs three times as long as a connection may stand still
- **THEN** she gets the whole welcome, and her stream stays open
