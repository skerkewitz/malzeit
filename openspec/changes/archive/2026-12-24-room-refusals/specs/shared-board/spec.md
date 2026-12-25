## ADDED Requirements

### Requirement: Open a large board in a room
A board that fits into the room SHALL replace the room's board when it is opened as a file, up to the
20 MB and 20,000 objects a room's board holds. Everyone SHALL get it as one change, which one undo
takes back, and nobody SHALL lose the connection for it.

#### Scenario: Open a board of 5 MB
- **WHEN** Anna and Stefan are in a room with one stroke, Anna opens a file of 5 MB with 100 strokes and agrees to replace the board, and then presses Ctrl+Z
- **THEN** both boards get the 100 strokes at once, both have the one stroke again after the undo, and neither saw a lost connection

### Requirement: Large work in progress
Work in progress of more than 4 MB, such as a whole large board being dragged, SHALL NOT be sent: the
others SHALL see it once it is done.

#### Scenario: Dragging a whole large board
- **WHEN** Anna drags all objects of a board of 10 MB, and then lets go
- **THEN** Stefan sees the objects at their new place once she lets go, and her browser sent none of them before

### Requirement: Why a change was taken back
When the server refuses a change that is too large to send, in bytes or in patches, the message SHALL
say that and not that the board is full. The browser SHALL go by the reason the server names (see "A
refusal says why for programs" in `room-server`), not by the status; when there is none, the message
SHALL name no cause.

#### Scenario: A change too large to send
- **WHEN** the server refuses a change of the user's because its request is too large
- **THEN** a message says the change is too large to send to the room, not that the board is full, and the change is taken back

#### Scenario: A refusal that names no reason
- **WHEN** a proxy in front of the server refuses a change with status 413
- **THEN** a message says the server did not take the change, and nothing about a full board

## MODIFIED Requirements

### Requirement: A change the room refuses
When the server refuses a change of the user's, the change SHALL be taken back on the user's
board and a message SHALL say so. When it refuses the change because the room's board would be
too large, in bytes or in objects, the message SHALL say that the board in the room is full.

#### Scenario: Pasting into a full board
- **WHEN** the room's board holds 19,900 objects and the user pastes 200 objects
- **THEN** a message says the board in the room is full, and the pasted objects are gone again

### Requirement: The browser checks a change against the room's limits
The browser SHALL check each change of the user's against the limits the room's welcome names
(server, "The welcome names the room's limits"), or 20,000 objects and 40,000 patches when it
names none. A change with more patches SHALL be taken back at once as one too large to send,
and a change after which the board the user sees would hold more objects as one the room refuses for a
full board (see "A change the room refuses"); neither SHALL be sent. A change within the limits SHALL be sent.

#### Scenario: A full board on a server with a smaller limit
- **WHEN** the server was started with `--max-objects 10`, the room's board holds 9 objects, and the user pastes 2 objects
- **THEN** a message says the board in the room is full, the pasted objects are gone again, and the browser sent no change for them

#### Scenario: A server with a larger limit
- **WHEN** the server was started with `--max-objects 30000`, the room's board holds 19,990 objects, and the user pastes 20 objects
- **THEN** the change is sent, the server takes it, and the board holds 20,010 objects
