## ADDED Requirements

### Requirement: The browser checks a change against the room's limits
The browser SHALL check each change of the user's against the limits the room's welcome names
(server, "The welcome names the room's limits"), or 20,000 objects and 20,000 patches when it
names none. A change with more patches, or after which the board the user sees would hold more
objects, SHALL be taken back at once as a change the room refuses for a full board (see "A change
the room refuses"), and SHALL NOT be sent. A change within the limits SHALL be sent.

#### Scenario: A full board on a server with a smaller limit
- **WHEN** the server was started with `--max-objects 10`, the room's board holds 9 objects, and the user pastes 2 objects
- **THEN** a message says the board in the room is full, the pasted objects are gone again, and the browser sent no change for them

#### Scenario: A server with a larger limit
- **WHEN** the server was started with `--max-objects 30000`, the room's board holds 19,990 objects, and the user pastes 20 objects
- **THEN** the change is sent, the server takes it, and the board holds 20,010 objects
