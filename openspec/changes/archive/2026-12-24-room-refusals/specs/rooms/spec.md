## ADDED Requirements

### Requirement: Too many rooms waiting to be joined
When the server refuses a new room because too many rooms wait to be joined (see "Which room gives
way" in `room-server`), the message SHALL say that, and to try again in a minute, and the board SHALL
stay as it was, not shared. malzeit SHALL tell this from a server whose rooms are all in use by the
reason the server names (see "Why there is no room for programs" in `room-server`).

#### Scenario: Too many rooms waiting to be joined
- **WHEN** the server can hold 100 rooms and holds only ten, made in the last minute, that nobody has joined, and Anna, whose board has a rectangle, clicks Share
- **THEN** a message says that too many new rooms are waiting to be joined and to try again in a minute, the address is still malzeit's own, and Anna's board has the rectangle

## MODIFIED Requirements

### Requirement: A server without a free room
When the server refuses a new room because every room it can hold has someone in it (see "A
limit on the number of rooms" in `room-server`), malzeit SHALL say in a message that the server has
no free room because every room is in use, and the board SHALL stay as it was, not shared.

#### Scenario: Share on a full server
- **WHEN** every room the server can hold has someone in it, and Anna, whose board has a rectangle, clicks Share
- **THEN** a message says that the server has no free room, the address is still malzeit's own, and Anna's board has the rectangle

#### Scenario: A room becomes free
- **WHEN** Anna's share was refused, the people of one room leave it, and Anna clicks Share again
- **THEN** Anna's board is shared as a new room
