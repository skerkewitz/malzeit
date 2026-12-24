## MODIFIED Requirements

### Requirement: Locked objects
The tool SHALL refuse to change or remove a locked object, unless the same step unlocks it. A locked
object in a frame SHALL go along when the frame is moved, as in a browser.

#### Scenario: A locked screenshot
- **WHEN** the agent moves an image that Stefan has locked
- **THEN** the tool refuses it and says that the image is locked

#### Scenario: A locked object in a frame that the agent moves
- **WHEN** a frame holds a locked note and the agent moves the frame
- **THEN** the note moves along and is still locked

### Requirement: Find a free place
On request, the tool SHALL move all new objects of a list together to a place where they cover nothing: near the
middle of what the person who last moved their view sees, or beside the board's objects when no view is known.
New objects whose place is relative to a frame that was on the board before SHALL keep that place.

#### Scenario: Next to what Stefan sees
- **WHEN** Stefan looks at two notes and the agent adds a drawing at a free place
- **THEN** the drawing covers neither note, and its parts lie to each other as the agent gave them

#### Scenario: Relative to a frame on the board
- **WHEN** the agent adds a new frame and, relative to a frame of Stefan's, a note, at a free place
- **THEN** the new frame goes to the free place, and the note is in Stefan's frame where the agent put it

### Requirement: Take back a change
The tool SHALL take back the agent's last change, whole, and on repeat the ones before it. It SHALL leave a property
that somebody else has changed since, and an object somebody else has deleted, as they are, and SHALL say which it
left. It SHALL take back only the agent's own changes. A name that the change moved to a new object SHALL mean the
earlier object again. Moving a frame SHALL be taken back with all that went along, locked objects too.

#### Scenario: Undo a drawing
- **WHEN** the agent has added ten objects in one list and takes it back
- **THEN** all ten disappear, and everything else on the board stays as it is

#### Scenario: Stefan wrote in the note since
- **WHEN** the agent changed a note's text and colour, Stefan then changed the text, and the agent takes its change back
- **THEN** the note has its old colour and Stefan's text

#### Scenario: Undo a removal
- **WHEN** the agent removed two objects from the middle of the drawing order and takes it back
- **THEN** both are back at their place in the drawing order

#### Scenario: Undo gives a name back
- **WHEN** the agent adds an object named "legend" twice, in two changes, takes the second back and then changes "legend"
- **THEN** the first object changes

#### Scenario: Undo a moved frame
- **WHEN** the agent moved a frame that holds a note and a locked note, and takes it back
- **THEN** the frame and both notes are where they were

## ADDED Requirements

### Requirement: Places relative to a frame
A patch that adds an object or sets its properties SHALL be able to say that its places count from the top left corner of
the frame the object is in after the patch, and patches with and without this SHALL be able to stand in one list. It
SHALL hold for everything of the object that is a place on the board. When the object is in no frame, the tool SHALL
refuse the list and say so. The room SHALL get places on the board.

#### Scenario: Fill a frame
- **WHEN** a frame is at 1000, 500 and the agent adds a note, a pen stroke and an arrow to it with relative places
- **THEN** Stefan sees each at that distance from the frame's top left corner

#### Scenario: Relative and not in one list
- **WHEN** a list adds one note at 5, 6 relative to its frame and another at 5, 6 without saying so
- **THEN** the first is 5, 6 from the frame's corner and the second at 5, 6 on the board

#### Scenario: Relative without a frame
- **WHEN** the agent gives a relative place to a note that is in no frame, and in the same list a new colour to another
- **THEN** the board is unchanged, and the tool says that the note is in no frame

### Requirement: Move a frame with what it holds
When the agent sets the place of a frame, everything the frame holds SHALL move along, through all levels, as it does in a
browser. A new size alone SHALL move nothing. An object that the same list gives a place SHALL have that place and not be
moved again. All of it SHALL be one change.

#### Scenario: Move the frame below down
- **WHEN** the agent makes one frame taller and sets a new `y` for the frame below it, which holds a frame with notes
- **THEN** the lower frame, the frame in it and the notes move down together, and what the first frame holds stays

#### Scenario: A place of its own
- **WHEN** a list moves a frame and gives one of its two notes a place
- **THEN** that note is at the place it was given and the other moved with the frame, whichever patch comes first

#### Scenario: An arrow to something outside
- **WHEN** the agent moves a frame with an arrow that sticks to a note outside
- **THEN** the arrow still ends at that note

### Requirement: Read places relative to the frame
On request, reading the board SHALL give the places of each object in a frame relative to that frame, marked as such,
and those of all others on the board. Such places SHALL be taken back by a patch that says they are relative, and leave
the object where it is. Without the request, all places SHALL be on the board.

#### Scenario: Read and give back
- **WHEN** the agent reads a note in a frame with relative places and sets the same place again, saying it is relative
- **THEN** the note is exactly where it was
