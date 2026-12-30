# Spec Delta

## ADDED Requirements

### Requirement: Read what others changed
On request, the tool SHALL give only what others changed on the board since the agent last read it, and by screen name who did it: the objects
added, as reading prints them; the id, type, name or text and new values of each object changed, null for a property taken away; the id, type and name
or text of each object removed; and changes of the board's description and tags. The options for handwriting and relative places SHALL
work as in reading the board.

#### Scenario: What Stefan did
- **WHEN** the agent has read the board, and Stefan adds a note, moves another one and deletes a stroke
- **THEN** the agent gets the new note, the id, text and new place of the other one, and the id and type of the stroke, each with "Stefan"

#### Scenario: Two people and one note
- **WHEN** Stefan moves a note and Anna writes in it
- **THEN** the agent gets the new place as Stefan's change and the new text as Anna's

#### Scenario: A moved frame with relative places
- **WHEN** Stefan moves a frame with ten notes in it, and the agent asks what changed with places relative to the frame
- **THEN** it gets the new place of the frame and nothing about the notes

#### Scenario: A new description
- **WHEN** Stefan changes the board's description and adds a tag
- **THEN** the agent gets the new description and the tag, with "Stefan"

### Requirement: Only what others made of the board
The agent's own changes SHALL be left out of what others changed. Of an object that both changed, only what the others made of it SHALL be told.
What was added and removed again in between, a property that is back at its old value, and an end of a connector that only followed its object SHALL
NOT be told.

#### Scenario: The agent changed the note too
- **WHEN** the agent moves a note, and Stefan then changes its colour
- **THEN** the agent gets the colour and not the place

#### Scenario: Came and went
- **WHEN** Stefan adds a note and deletes it, and moves another one and back
- **THEN** the agent is told of no change

#### Scenario: A box with an arrow
- **WHEN** Stefan moves a box that an arrow sticks to
- **THEN** the agent gets the new place of the box and nothing about the arrow

### Requirement: Since the last read
The last read SHALL be the agent's last reading of the whole board or its last question for what others changed. Reading the objects of one
type, a selection or a picture SHALL NOT count, as they show only a part. The tool SHALL refuse the question before the agent has read the whole
board, and say that it has to read first. It SHALL refuse the question together with a type of object. A tool that joined
before it could answer SHALL refuse it, and not give the whole board.

#### Scenario: Asked twice
- **WHEN** the agent asks what others changed, and asks again while nobody changes anything
- **THEN** the second answer has no change

#### Scenario: Only the notes were read
- **WHEN** the agent has read the board, Stefan changes a note, and the agent reads only the notes and then asks what others changed
- **THEN** it is told of Stefan's change

#### Scenario: Never read
- **WHEN** the agent asks what others changed before it has read the board
- **THEN** the tool refuses it and says to read the whole board first

### Requirement: Who changed it after a lost connection
After a lost connection the tool SHALL still tell everything that is different from the last read. For what changed while it was away it SHALL say
that it is not known who did it. What the agent itself had sent SHALL NOT be told as a change of others.

#### Scenario: Changed during a drop
- **WHEN** Stefan moves a note, the agent's connection is lost, and Stefan writes in the note before the agent is back
- **THEN** the agent gets the new place as Stefan's change, and the new text with the remark that it is not known who wrote it

### Requirement: A change tells that others changed something
When others changed something since the agent's last read, the answer to a change of the agent SHALL say how many objects, and no more. The board's
description and tags SHALL count as one. When there is nothing, or the agent has not read the board, the answer SHALL say nothing about it.

#### Scenario: Stefan drew meanwhile
- **WHEN** Stefan changes one note and deletes another after the agent read the board, and the agent then makes a change
- **THEN** the answer says that others changed 2 objects
