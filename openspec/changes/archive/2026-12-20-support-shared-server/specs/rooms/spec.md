# Spec Delta

## MODIFIED Requirements

### Requirement: A room that is gone
When a room link leads to no room, because the server was restarted, the room stood empty
until the server removed it (see "Empty rooms expire" and "A limit on the number of rooms" in
`server`), or the link is wrong, malzeit SHALL say that the room is gone. If the browser has
kept a copy of that room's board, malzeit SHALL offer to share that copy as a new room; it
SHALL also offer to go to the user's own board.

#### Scenario: Server restarted
- **WHEN** Stefan was in a room with a note "API", the server is restarted, and Stefan reloads the page
- **THEN** malzeit says the room is gone, and sharing the kept copy gives a new room whose board has the note "API"

#### Scenario: Room expired
- **WHEN** Stefan was in a room with a note "API", left it, and opens its link after the server removed the room
- **THEN** malzeit says the room is gone, and sharing the kept copy gives a new room whose board has the note "API"

### Requirement: Losing the connection
When the connection to the server drops, malzeit SHALL say so, SHALL let the user go on
drawing, and SHALL send the user's changes when the connection is back, after which the board
SHALL hold everyone's changes. If the room is gone by then, malzeit SHALL treat it as a room
that is gone, with the user's changes in the kept copy. An event stream the server closed
because the browser did not keep up (see "A stream that does not keep up is closed" in
`server`) SHALL count as such a drop.

#### Scenario: Short drop
- **WHEN** Anna's connection drops for ten seconds, she draws a stroke meanwhile, and Stefan draws a rectangle
- **THEN** once Anna is connected again, both boards have the stroke and the rectangle

#### Scenario: The server closes the stream
- **WHEN** the server closes Anna's event stream because her browser did not keep up, Stefan draws a rectangle, and Anna draws a stroke
- **THEN** Anna's browser connects again by itself, and both boards have the stroke and the rectangle

## ADDED Requirements

### Requirement: A server without a free room
When the server refuses a new room because every room it can hold has someone in it (see "A
limit on the number of rooms" in `server`), malzeit SHALL say in a message that the server has
no free room, and the board SHALL stay as it was, not shared.

#### Scenario: Share on a full server
- **WHEN** every room the server can hold has someone in it, and Anna, whose board has a rectangle, clicks Share
- **THEN** a message says that the server has no free room, the address is still malzeit's own, and Anna's board has the rectangle

#### Scenario: A room becomes free
- **WHEN** Anna's share was refused, the people of one room leave it, and Anna clicks Share again
- **THEN** Anna's board is shared as a new room
