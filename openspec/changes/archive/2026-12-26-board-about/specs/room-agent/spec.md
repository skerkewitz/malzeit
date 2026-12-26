# room-agent Delta

## ADDED Requirements

### Requirement: The description and the tags from the tool
Reading the board SHALL give its description and its tags beside the objects. In a change the agent SHALL be able to set or take away the
description and to add and remove single tags, by the rules of `board-description`, so that tags which others add meanwhile stay. A list with a text that
is too long or with too many tags SHALL be refused. Undo SHALL take back only what the agent set. The skill SHALL say where both stand in a file
and how to search a folder of files for them.

#### Scenario: The agent reads what the board is about
- **WHEN** Stefan describes the board as "How login works" with the tag "API" and the agent reads the board
- **THEN** it gets the description and the tag, and they are not among the objects

#### Scenario: The agent describes the board
- **WHEN** the agent sets the description and adds the tag "login" to a board with the tag "API"
- **THEN** everybody in the room has the new description and both tags, and undo takes back the description and "login"

#### Scenario: A tag that is too long
- **WHEN** the agent adds a tag of 31 characters
- **THEN** the change is refused with the limit, and nothing changes
