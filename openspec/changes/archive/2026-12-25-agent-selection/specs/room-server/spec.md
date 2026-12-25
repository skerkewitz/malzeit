## ADDED Requirements

### Requirement: A person's selection for a participant
A participant of a room SHALL be able to ask what one other person in it has selected. The server SHALL pass the question to that person's
page alone, and the ids that page answers with to the participant who asked and to nobody else. It SHALL tell the
person whose selection it is, and nobody else in the room, that this participant asked. The server SHALL keep none of the ids.

#### Scenario: Only the one person is asked and told
- **WHEN** an agent, Stefan and Anna are in a room and the agent asks for Stefan's selection
- **THEN** the server asks Stefan's page, the agent gets the ids from it, Stefan is told that the agent asked, and Anna gets no message at all

### Requirement: Whose page tells a selection
The server SHALL ask only a page that said on joining that it can tell its selection. When there is no such page, or the page has gone
or has not answered within 8 seconds, it SHALL tell the participant who asked, and SHALL tell these two cases apart. It SHALL take
an answer only from the page it asked and drop any other without an error. An answer with more ids than the board may
hold objects SHALL be refused with status 413.

#### Scenario: Another page answers
- **WHEN** the server asked Stefan's page and Anna's page answers the same question
- **THEN** the agent gets nothing from Anna's page, and gets Stefan's selection when it comes

#### Scenario: The person's page does not answer
- **WHEN** the page of the person does not answer within 8 seconds, or closes before it did
- **THEN** the participant who asked is told that there was no answer, and no other page is asked

#### Scenario: A page that cannot tell its selection
- **WHEN** a participant asks for the selection of somebody who has left, or whose page is of an older malzeit
- **THEN** the server asks nobody and says at once that there is no page to ask

## MODIFIED Requirements

### Requirement: Limits on pictures of the board
The server SHALL refuse with an error status a picture that is no PNG, is larger than 2 MB (2,097,152 bytes) or has a
side longer than 1568 pixels. It SHALL refuse with status 429 a question from a participant whose last one is still open,
a fifth open question in a room, and more than 30 questions in a room within a minute. A question for a selection (see "A person's
selection for a participant") SHALL count as one for a picture does.

#### Scenario: Asked in a loop
- **WHEN** a participant asks for 31 pictures within a minute, each after the one before was answered
- **THEN** the server refuses the last one with status 429, and takes a question again a minute after the first

#### Scenario: Two at once
- **WHEN** a participant asks for a second picture before the first has come
- **THEN** the server refuses the second with status 429, and the first still comes

#### Scenario: A picture and a selection at once
- **WHEN** a participant asks for a person's selection before the picture it asked for has come
- **THEN** the server refuses the second question with status 429, and the picture still comes
