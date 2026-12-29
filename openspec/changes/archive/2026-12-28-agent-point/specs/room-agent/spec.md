## ADDED Requirements

### Requirement: Point at something
On request, the tool SHALL show the people in the room an object or a place on the board with the agent's pointer. An object SHALL be
found as in "Refer to objects". Several objects SHALL be shown one after the other in the order given. Pointing SHALL change neither the
board nor anybody's view. The command SHALL end when the pointing is over, and the other commands SHALL work meanwhile.

#### Scenario: Point at a box
- **WHEN** the agent points at a box it added, by the name it gave it
- **THEN** Stefan sees the pointer of Claude (AI) and its trail at the box, then neither any more, and the board and his view are as before

#### Scenario: One after the other
- **WHEN** the agent points at a box, an arrow and a note in one command
- **THEN** the pointer goes to the box, then to the arrow and then to the note

#### Scenario: Point at a place
- **WHEN** the agent points at the place 300, 180
- **THEN** a trail runs round that place, and the pointer rests beside it

#### Scenario: Deleted before its turn
- **WHEN** the agent points at two notes and Stefan deletes the second while the first is shown
- **THEN** the pointer goes away after the first, and the answer says that the second is no longer on the board

#### Scenario: Reading while pointing
- **WHEN** the agent reads the board while it points
- **THEN** it gets the objects at once, and the pointing goes on

### Requirement: How the agent points
The agent's pointer SHALL move to the object, draw a trail of the laser pointer once round it, and rest at the end of the trail. Along a
connector the trail SHALL follow its line in place of going round. The trail SHALL stay whole for as long as the pointer rests, and fade
afterwards as anybody's does. Pointing SHALL send no more often than a browser does.

#### Scenario: An arrow
- **WHEN** the agent points at an arrow that bends round a box
- **THEN** the trail follows the arrow's line from its start to its end

### Requirement: When the agent cannot point
When an object cannot be found, nobody else is in the room, or the agent is pointing already, the tool SHALL say so and point at nothing.

#### Scenario: One of the objects is not there
- **WHEN** the agent points at two objects and one of them is not on the board
- **THEN** the tool says which one, and no pointer shows at all

#### Scenario: Nobody is there
- **WHEN** the agent is alone in the room and points at a note
- **THEN** the tool says that nobody is there to see it

### Requirement: How long the agent points
The pointer SHALL stay at each object for 5 seconds, or for the time the agent gives, from 1 to 30 seconds. One command SHALL take at most
100 seconds; the tool SHALL refuse a longer one before it points at anything.

#### Scenario: Too long
- **WHEN** the agent asks for 31 seconds at an object, or for 20 objects of 5 seconds each
- **THEN** the tool refuses it and says how long it may take

### Requirement: Point at an object larger than the window
When an object is larger than the window of somebody who sees part of it, the trail and the pointer SHALL lie inside what that person sees. With
several such people it SHALL be what the one who moved last sees.

#### Scenario: A frame larger than the window
- **WHEN** Stefan sees only the middle of a large frame and the agent points at the frame
- **THEN** the trail and the pointer lie inside what Stefan sees

### Requirement: Who does not see where the agent points
The answer SHALL say for each object, or for the place, which people did not have it in their view when the pointer was there, as far as the tool knows their
views. It SHALL name separately the people whose view it does not know, as somebody who has not moved since the agent joined.

#### Scenario: Anna looks elsewhere
- **WHEN** Stefan has a note in his view, Anna looks at another part of the board, and the agent points at the note
- **THEN** the answer says that the note is outside Anna's view, does not name Stefan, and Anna's view stays where it is

#### Scenario: Somebody who has not moved
- **WHEN** Stefan has not moved his pointer or his view since the agent joined, and the agent points at a note
- **THEN** the answer says that Stefan's view is not known

### Requirement: Pointing ends
The agent's pointer SHALL go away when the pointing is over. When the command is interrupted or the agent leaves, the pointer and
the trail SHALL go away at once.

#### Scenario: Interrupted
- **WHEN** the command is stopped while the agent points
- **THEN** the pointer and the trail go away at once, and the agent stays in the room

#### Scenario: Leave while pointing
- **WHEN** the agent leaves while it points
- **THEN** its pointer and its trail are gone with it
