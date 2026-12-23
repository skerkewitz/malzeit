## ADDED Requirements

### Requirement: Who looked at a picture
When a coding agent in the room gets a picture of the board (see "See a picture of the board" in `room-agent`), everyone
else in the room SHALL see it in the row of people: a small eye at the agent's avatar for about ten seconds, and in the
avatar's tooltip the time it last looked, for as long as the agent is in the room. Nobody SHALL be asked to allow the picture.

#### Scenario: Claude looks at the board
- **WHEN** Stefan and Claude are in a room and Claude gets a picture of the board
- **THEN** Stefan sees an eye at Claude's avatar, it goes by itself, and the avatar's tooltip still says when Claude looked
