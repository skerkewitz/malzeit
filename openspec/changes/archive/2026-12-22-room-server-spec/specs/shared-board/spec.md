## MODIFIED Requirements

### Requirement: One version of malzeit in a room
Everyone in a room SHALL run a malzeit that can draw every object the room holds, so that
leaving out what a browser cannot draw never makes boards differ: a room takes no browser of
an older version (see "A room's malzeit version" in `room-server`). A program that is not malzeit
and sends objects or properties malzeit cannot draw is outside this promise; boards MAY then
differ.

#### Scenario: Two versions
- **WHEN** Anna's browser is in a room and Stefan joins with a newer malzeit that can draw a shape Anna's cannot
- **THEN** Anna is out of the room before Stefan's first change, and every board in the room draws every object

#### Scenario: A foreign sender
- **WHEN** a program that is not malzeit sets a colour on a note that malzeit cannot draw
- **THEN** the server keeps it, and the browsers in the room may keep the note as it was
