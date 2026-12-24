## ADDED Requirements

### Requirement: Colours by their names
Wherever an object can have a colour, the tool SHALL take each of the names black, red, blue, green, orange, grey, yellow,
pink and purple, and send its value. Blue, green and orange SHALL be the colours of notes for a note or a fill, and the
line colours for everything else. What the tool says is allowed for a colour SHALL list these names.

#### Scenario: A text colour by its name
- **WHEN** the agent sets the text colour of a shape to "red"
- **THEN** the shape's text is `#e03131`

#### Scenario: Blue for an outline and a fill
- **WHEN** the agent adds a shape with the colour "blue" and the fill "blue"
- **THEN** its outline is `#1971c2` and its fill `#a5d8ff`

#### Scenario: An unknown text colour
- **WHEN** the agent sets the text colour of a shape to "teal"
- **THEN** the board is unchanged, and the tool lists the names it takes

### Requirement: What others did to an added object
Undo SHALL keep an object that the agent added when somebody else has changed its text, style, place, size, lock, group or
frame since, or has stuck a connector to it or put something into it, and SHALL say what was done. All other objects that the
change added SHALL go. The agent's own later changes, the drawing order alone, and a connector that only followed what it
sticks to SHALL NOT count.

#### Scenario: Stefan wrote in a note the agent added
- **WHEN** the agent adds two notes in one list, Stefan writes in one of them, and the agent takes its change back
- **THEN** that note stays with Stefan's words, the other goes, and the tool says that somebody else changed the text of the first

#### Scenario: Stefan only selected it
- **WHEN** the agent adds a note, Stefan selects it, opens it and closes it unchanged, and the agent takes its change back
- **THEN** the note goes

#### Scenario: The agent changed its own object later
- **WHEN** the agent adds a note, changes its text in a second change, and takes both back
- **THEN** the note goes

#### Scenario: Stefan's arrow to the agent's box
- **WHEN** the agent adds two boxes, Stefan draws an arrow from one of them to a note of his, and the agent takes its change back
- **THEN** that box stays with Stefan's arrow stuck to it, the other box goes, and the tool says why the first stayed

#### Scenario: Stefan's note in the agent's frame
- **WHEN** the agent adds a frame with a note, Stefan drags a note of his into the frame, and the agent takes its change back
- **THEN** the frame stays with Stefan's note in it, the agent's note goes, and the tool says why the frame stayed

#### Scenario: Stefan moved a box with an arrow
- **WHEN** the agent adds two boxes and an arrow between them, Stefan moves one box, and the agent takes its change back
- **THEN** the box that Stefan moved stays where he put it, and the other box and the arrow go

## MODIFIED Requirements

### Requirement: Take back a change
The tool SHALL take back the agent's last change, on repeat the ones before it, and no change of others. It SHALL leave a
property that somebody else has changed since, and an object somebody else has deleted, and SHALL say which (see also "What
others did to an added object"). A name that the change moved to a new object SHALL mean the earlier object again. Moving a
frame SHALL be taken back with all that went along, locked objects too.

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
