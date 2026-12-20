## ADDED Requirements

### Requirement: A room's malzeit version
A browser SHALL send the highest file format version it can draw, a whole number, when it
creates a room, joins or connects again, and with each batch of messages. A room SHALL keep
the highest number it has been sent. The server SHALL refuse a browser whose number is lower
with status 409, and SHALL accept any higher number. The server SHALL compare the numbers
only.

#### Scenario: An older browser joins
- **WHEN** a room was made by a browser that sent version 4, and a browser that sends version 3 opens its event stream
- **THEN** the server refuses the stream with status 409, and the room's people do not change

#### Scenario: The same version
- **WHEN** a room was made by a browser that sent version 3, and another browser that sends version 3 joins
- **THEN** the second browser gets the welcome with the board

### Requirement: A newer browser raises the room's version
When a browser joins with a number higher than the room's, the room SHALL take that number.
Everyone in the room with a lower number SHALL get an event that says the room uses a newer
malzeit, after which the server SHALL close their streams and they SHALL be out of the room
at once, before the newer browser gets its welcome.

#### Scenario: A newer browser joins
- **WHEN** Anna's browser, which sent version 3, is in a room, and Stefan joins with version 4
- **THEN** Anna's stream gets the event that the room uses a newer malzeit and then closes, Anna is out of the room, and Stefan's welcome lists only Stefan

#### Scenario: Anna's next message
- **WHEN** Anna was taken out of the room by a newer browser and her browser posts a message with version 3
- **THEN** the server refuses it with status 409

### Requirement: A page that sends no version
A request that carries no version comes from a malzeit older than this check. The server
SHALL answer its event stream and its messages with status 404, as for a room that is gone,
and SHALL refuse its new room with status 409. A version that is not a whole number from 1 to
2,147,483,647 SHALL be refused with status 400.

#### Scenario: A tab of malzeit 0.2.0
- **WHEN** a room exists and a page posts a batch to it with a client id and messages but no version
- **THEN** the server answers with status 404

#### Scenario: A new room without a version
- **WHEN** a page asks for a new room with objects but no version
- **THEN** the server refuses it with status 409, and no room is made

### Requirement: A change is applied once
The server SHALL apply a change of a person at most once, also when their browser sends it
again after they were out of the room. The room SHALL remember the change ids of the people
who left, at least 10,000 of them over all who left, and forget the ids of the person who left
first when it needs room for more.

#### Scenario: Back after a long drop
- **WHEN** the server applied Anna's move of a note, her stream and the answer to her POST were lost, she stayed away longer than the grace period, Stefan moved the note again, and Anna's browser connects again and sends her move again
- **THEN** the note stays where Stefan put it, and Anna's welcome lists her move as applied
