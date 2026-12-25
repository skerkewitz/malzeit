# shared-board Specification

## Purpose
One board that everyone in a room changes at the same time: every change reaches everyone, and
when two changes meet, the outcome is the same on every board.

## Requirements

### Requirement: Everyone draws at the same time
Everyone in a room SHALL be able to use every tool at any moment, without waiting for anyone
and without asking for control. Each person's tool, colour, width, selection and view SHALL be
their own. A room SHALL work with eight people drawing at once.

#### Scenario: Two draw at once
- **WHEN** Anna draws a stroke while Stefan draws a rectangle in the same room
- **THEN** both boards show the stroke and the rectangle

#### Scenario: Eight people
- **WHEN** eight people in a room each draw a stroke at the same time
- **THEN** every board shows all eight strokes

### Requirement: Changes reach everyone as they happen
Every change a person makes SHALL show on the boards of everyone else in the room as it
happens. Work in progress SHALL show as well: a stroke while it is drawn, a line, shape or
arrow while it is dragged, and objects while they are moved, resized or erased. A text or note
being written SHALL show to the others once its writer finishes it; a Mermaid source being
edited SHALL show whenever the editor's board redraws it.

#### Scenario: A stroke in progress
- **WHEN** Stefan presses the mouse button and draws a long stroke slowly
- **THEN** Anna sees the stroke grow while Stefan still holds the button

#### Scenario: A note being moved
- **WHEN** Stefan drags a note across the board
- **THEN** Anna sees the note move along before Stefan lets go

### Requirement: The same board for everyone
The changes of everyone in a room SHALL be put in one order, and every board in the room SHALL
apply them in that order, so that once nobody changes anything, every board holds the same
objects in the same drawing order with the same properties.

#### Scenario: After a busy minute
- **WHEN** four people draw, move and erase on the same board for a minute and then stop
- **THEN** all four boards hold the same objects in the same order

### Requirement: When two changes meet
When two people change the same property of the same object at about the same time, the
change put last in the room's order SHALL win on every board. Changes to different properties
of the same object SHALL both be kept. An object's place and size SHALL count as one
property, so that two moves never mix into a place neither person chose.

#### Scenario: Both drag the same note
- **WHEN** Anna and Stefan drag the same note at the same time to different places
- **THEN** on both boards the note ends at the same one of the two places

#### Scenario: Move and recolour
- **WHEN** Anna moves a note while Stefan makes it blue
- **THEN** on both boards the note is blue and where Anna put it

### Requirement: Deleted objects stay deleted
An object that someone deletes SHALL stay deleted, also when someone else changes it at the
same moment. A person who is moving, resizing or writing in that object at that moment SHALL
see it disappear and their gesture end.

#### Scenario: Erased while moved
- **WHEN** Anna drags a rectangle while Stefan erases it
- **THEN** the rectangle is gone on both boards, and Anna's drag ends

#### Scenario: Erased while written in
- **WHEN** Anna is writing in a note and Stefan erases it
- **THEN** the note is gone on both boards and Anna's writing field closes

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

### Requirement: Arranging in a room
Groups, locks and the drawing order SHALL be the same on every board of a room. Each SHALL count as
one property of an object, so that arranging and other changes to the object are both kept, and of
two that meet, the last wins. A lock holds for everyone, and everyone MAY unlock.

#### Scenario: Both bring something to the front
- **WHEN** Anna brings one shape to the front while Stefan brings another to the front
- **THEN** both boards show the same one of the two on top

#### Scenario: Locked by someone else
- **WHEN** Anna locks a note and Stefan drags it
- **THEN** the note stays where it is on both boards, and Stefan can unlock it

#### Scenario: Grouped while moved
- **WHEN** Anna drags a note while Stefan groups it with a rectangle
- **THEN** on both boards the note is where Anna put it and in a group with the rectangle

### Requirement: A text changed while it is open
When the text of a note, a shape or a text changes in the room while a person has it open for
writing, that person's field SHALL say at once who changed it, as "Anna changed this text",
and SHALL keep what the person has typed.

#### Scenario: Anna changes the note Stefan writes in
- **WHEN** Stefan has a note open and has typed "Tuesday", and Anna opens the same note, writes "Monday" and finishes
- **THEN** Stefan's field says "Anna changed this text" and still holds "Tuesday"

### Requirement: Asked before a text is replaced
When a person finishes writing and their text differs from both the text they opened and the
text the object has now, their text SHALL NOT replace the other one without asking. A dialog
SHALL name the other person and offer to keep the person's own text, the other text, or both;
Escape SHALL keep both. Until the person answers, the object SHALL show the other text. When
the person's text is the one they opened, or the same as the other text, nothing SHALL be
asked.

#### Scenario: Both write in the same note
- **WHEN** Anna and Stefan open the same note, Anna writes "Monday" and finishes, and Stefan then writes "Tuesday" and finishes
- **THEN** Stefan is asked whether to keep his text, Anna's or both, while the note says "Monday" on both boards

#### Scenario: Only looked
- **WHEN** Stefan opens a note, Anna changes its text meanwhile, and Stefan closes the note without typing
- **THEN** nothing is asked and the note keeps Anna's text

### Requirement: What keeping both and keeping one leave
Keeping both SHALL leave the object with the other text and add a copy of the object with the
person's text, to the right of it as a duplicate is placed (clipboard spec, "Duplicate").
Keeping one's own text SHALL set it on the object. Whatever else the person changed while
writing, such as a note's colour, SHALL be kept whatever they answer. Each answer SHALL be one step of
the person's undo history.

#### Scenario: Keep both
- **WHEN** Stefan is asked about the note of "Both write in the same note" and presses Escape
- **THEN** on both boards the note says "Monday" and a copy of it to its right says "Tuesday"

#### Scenario: Keep mine
- **WHEN** Stefan is asked about the note of "Both write in the same note" and keeps his text
- **THEN** on both boards the note says "Tuesday" and there is no copy

### Requirement: Ticks that meet another change of the text
In a room, ticking or unticking a box SHALL change only that box. When someone else changes the
text of the same object at about the same time, once both changes have reached everyone, the object
SHALL hold the other person's text with the box as the person set it. When the box's line is no
longer in that text, or the object has no text any more, the tick SHALL do nothing. Each of a connector's three texts
SHALL count by itself.

#### Scenario: Two people tick different boxes
- **WHEN** a note lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards

#### Scenario: Two people tick in a shape or a text
- **WHEN** a rectangle or a text lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards

#### Scenario: The line is gone
- **WHEN** Anna ticks "slides" while Stefan takes that line out of the note
- **THEN** the note has Stefan's text on both boards

#### Scenario: The shape's text is gone
- **WHEN** Anna ticks a box in a rectangle while Stefan deletes all of its text
- **THEN** the rectangle has no text on both boards

#### Scenario: Two people tick on an arrow
- **WHEN** the text at the end of an arrow lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards

### Requirement: Two people at the texts of one connector
In a room, two people SHALL be able to write different texts of one connector at the same time, and
both texts SHALL be kept without asking. Two people who write the same one SHALL be asked as for a note
(see "Asked before a text is replaced"); keeping both SHALL add a copy of the connector.

#### Scenario: Two ends of one arrow
- **WHEN** Anna opens the text at an arrow's start and Stefan the one at its end, Anna writes "1" and finishes, and Stefan writes "n" and finishes
- **THEN** both see "1" at the arrow's start and "n" at its end, and nobody is asked

#### Scenario: Both write on the same arrow
- **WHEN** Anna and Stefan open the text on the line of one arrow, Anna writes "reads" and finishes, and Stefan writes "calls", finishes and keeps his own
- **THEN** Stefan was asked which text to keep, and both see "calls" on the arrow

### Requirement: Polygons in a room
The others in a room SHALL see a polygon while it is drawn, from its third corner on. The corners of a polygon SHALL
count as part of its place and size, so that when two people change them at the same time, one of the two changes lands
whole.

#### Scenario: Watch a polygon being drawn
- **WHEN** two people are in a room and one sets the corners of a polygon and closes it
- **THEN** the other sees it before it is closed, and afterwards has the same polygon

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

### Requirement: Arcs in a room
The start, the end and the hole of an arc SHALL be properties of their own, so that two people who change different ones at the same time
both get their way.

#### Scenario: Two people turn one end each
- **WHEN** Stefan sets the start of an arc while Anna sets its end
- **THEN** both see the arc with the new start and the new end

### Requirement: Shadows in a room
The shadow of an object SHALL be one property: people who change it and something else at the same time all get their way, and of two changes of the shadow the last one counts as a whole.

#### Scenario: One raises, another fills
- **WHEN** Anna picks Raised for a shape while Stefan picks another fill
- **THEN** both see the shadow and the new fill

### Requirement: Smooth corners in a room
Which corners of a polygon are smooth SHALL count as part of its corners, so that when two people change them at the same time, one of the
two changes lands whole.

#### Scenario: Two change the corners of a polygon
- **WHEN** Anna makes a corner of a polygon smooth and Ben then adds a corner before it
- **THEN** both see the same polygon, with the corner smooth that Anna chose


### Requirement: Gradients in a room
The gradient of a shape SHALL be one property beside its first colour: two people who change one of the two each at the same time both get their way, and of two changes of the
gradient the last one counts as a whole.

#### Scenario: One turns the gradient, another picks the first colour
- **WHEN** Anna sets the angle of a gradient while Stefan picks another first colour
- **THEN** both see the new angle and the new colour
