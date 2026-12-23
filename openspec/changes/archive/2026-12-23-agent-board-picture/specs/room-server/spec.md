## ADDED Requirements

### Requirement: A picture of the board for a participant
A participant of a room SHALL be able to ask for a picture of the board. The server SHALL pass the question to one page
in the room, and that page's picture to the participant who asked and to nobody else. It SHALL take a picture only from a page it
asked, and SHALL drop any other without an error. Everyone else in the room SHALL be told who got a picture. The server
SHALL keep no picture once it is passed on, and none for a participant who has gone.

#### Scenario: Asked and answered
- **WHEN** an agent, Stefan and Anna are in a room, the agent asks for a picture, and the page the server asked sends one
- **THEN** the agent gets the picture, and Stefan and Anna are told that the agent looked

#### Scenario: A page that was not asked
- **WHEN** the server asked Stefan's page and Anna's page sends a picture for the same question
- **THEN** the agent gets nothing from Anna's page, and gets Stefan's picture when it comes

#### Scenario: Not in the room
- **WHEN** a client that is not in the room asks for a picture
- **THEN** the server refuses it with status 403, and no page is asked

### Requirement: Which tab draws
The server SHALL ask only pages that said on joining that they can draw a picture, and first the one whose user was
active last. When a page has not answered within 8 seconds, has gone, or says that it cannot, the server SHALL
ask the next one, three at most, and SHALL still take a late picture until the question is over. When no page is left, it
SHALL tell the participant who asked, and SHALL tell apart that there was no page to ask and that none answered.

#### Scenario: The active page first
- **WHEN** Stefan and Anna have the room open, Anna moved her pointer last, and an agent asks for a picture
- **THEN** the server asks Anna's page

#### Scenario: A page closes midway
- **WHEN** the server has asked Anna's page and she closes it before it answered
- **THEN** the server asks Stefan's page at once

#### Scenario: A page that hangs
- **WHEN** the page the server asked does not answer within 8 seconds
- **THEN** the server asks the next page

#### Scenario: Only older pages
- **WHEN** the only page in the room is of a malzeit that cannot draw pictures for others
- **THEN** the server asks nobody and says at once that there is no page to ask

### Requirement: Limits on pictures of the board
The server SHALL refuse with an error status a picture that is no PNG, is larger than 2 MB (2,097,152 bytes) or has a
side longer than 1568 pixels. It SHALL refuse with status 429 a question from a participant whose last one is still open,
a fifth open question in a room, and more than 30 questions in a room within a minute.

#### Scenario: Asked in a loop
- **WHEN** a participant asks for 31 pictures within a minute, each after the one before was answered
- **THEN** the server refuses the last one with status 429, and takes a question again a minute after the first

#### Scenario: Two at once
- **WHEN** a participant asks for a second picture before the first has come
- **THEN** the server refuses the second with status 429, and the first still comes
