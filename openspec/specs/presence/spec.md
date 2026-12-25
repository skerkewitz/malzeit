# presence Specification

## Purpose
Seeing where the others are: everyone's pointer on the board like a laser pointer in a
presentation, and following another person's view to see what they see.

## Requirements

### Requirement: Everyone's pointer
While a person's pointer is over their board, everyone else in the room SHALL see it at the
same place on the board, as a dot in that person's colour with their name next to it, moving
as it moves. It SHALL disappear when the pointer leaves that person's board or the person
leaves the room. A person SHALL NOT see their own pointer drawn this way.

#### Scenario: Pointing at a note
- **WHEN** Stefan moves his pointer onto a note, and Anna's view shows the note elsewhere on her screen
- **THEN** Anna sees a dot in Stefan's colour with "Stefan" on the note, where Stefan points

#### Scenario: Pointer leaves the board
- **WHEN** Stefan moves his pointer off the board onto the toolbar
- **THEN** Anna no longer sees Stefan's pointer

### Requirement: Follow a person
Clicking a person in the row of people SHALL follow them: the user's view SHALL pan and zoom so
that the board shows everything that person sees, centred, also as
they pan and zoom. The row SHALL mark the person being followed. Following SHALL stop
when the user pans or zooms, clicks the person again, follows someone else, or presses Escape with nothing else
left to end (see `giving-up`), or the person leaves the room. Following SHALL NOT stop the user from drawing.

#### Scenario: Follow Stefan
- **WHEN** Anna clicks Stefan in the row and Stefan then zooms into a note
- **THEN** Anna's view zooms in with Stefan's and shows the note as Stefan sees it

#### Scenario: Look away
- **WHEN** Anna follows Stefan and turns the mouse wheel
- **THEN** Anna's view zooms at her pointer, following stops, and Stefan's next pan does not move Anna's view

#### Scenario: Escape stops following
- **WHEN** Anna follows Stefan with the lasso active and an object selected, and presses Escape three times
- **THEN** the selection is cleared, then Select is active, then following stops, and Stefan's next pan does not move Anna's view

### Requirement: Who is writing
While a person writes in a note, a text, the text of a shape or a connector, or a frame's name, everyone
else in the room SHALL see that object outlined in that person's colour, with their name at its
top left corner, as large at every zoom. The outline SHALL follow the object when it moves and SHALL
disappear when the person finishes writing or leaves the room. It SHALL NOT keep anyone from
selecting, moving or writing in the object. A person SHALL NOT see this outline for their own
writing.

#### Scenario: Anna sees Stefan writing
- **WHEN** Stefan opens a note and types in it
- **THEN** Anna sees the note outlined in Stefan's colour with "Stefan" at its corner

#### Scenario: Stefan finishes
- **WHEN** Stefan, writing in a note, presses Escape
- **THEN** Anna no longer sees the outline, and she sees Stefan's text in the note

#### Scenario: Stefan writes on an arrow
- **WHEN** Stefan opens the text on an arrow's line and types in it
- **THEN** Anna sees the arrow outlined in Stefan's colour until he presses Escape

### Requirement: Who looked at a picture
When a coding agent in the room gets a picture of the board (see "See a picture of the board" in `room-agent`), everyone
else in the room SHALL see it in the row of people: a small eye at the agent's avatar for about ten seconds, and in the
avatar's tooltip the time it last looked, for as long as the agent is in the room. Nobody SHALL be asked to allow the picture.

#### Scenario: Claude looks at the board
- **WHEN** Stefan and Claude are in a room and Claude gets a picture of the board
- **THEN** Stefan sees an eye at Claude's avatar, it goes by itself, and the avatar's tooltip still says when Claude looked

### Requirement: Who asked for your selection
When a coding agent in the room gets to know what the user has selected (see "Know what a person has selected" in `room-agent`), the user
SHALL see it as they see that it looked at a picture: the small eye at the agent's avatar, and the time in the
avatar's tooltip, beside the time it last looked at a picture. Nobody else SHALL see that the agent asked, nor what was selected. Nobody
SHALL be asked to allow it.

#### Scenario: Claude asks for Stefan's selection
- **WHEN** Stefan, Anna and Claude are in a room and Claude asks what Stefan has selected
- **THEN** Stefan sees an eye at Claude's avatar, which goes by itself, and its tooltip says when Claude saw his selection; Anna sees neither
