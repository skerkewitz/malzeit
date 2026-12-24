## MODIFIED Requirements

### Requirement: Refer to objects
New objects in a list SHALL be able to carry a short name that the rest of the list uses for them, and the tool SHALL
say which id each one got. An object on the board SHALL be found by its id, by the name the agent gave it, or by the
start of its id, in this order. A start that fits several objects SHALL be refused.

#### Scenario: An ambiguous id
- **WHEN** the agent changes an object by the start of an id that two objects share
- **THEN** the tool refuses it, says so, and the board is unchanged

### Requirement: Take back a change
The tool SHALL take back the agent's last change, whole, and on repeat the ones before it. It SHALL leave a property
that somebody else has changed since, and an object somebody else has deleted, as they are, and SHALL say which it
left. It SHALL take back only the agent's own changes. A name that the change moved to a new object SHALL mean the
earlier object again.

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

## ADDED Requirements

### Requirement: Names last while the agent is in the room
The tool SHALL keep the names the agent gives to new objects until the agent leaves, and SHALL take them in later
commands wherever it takes an object's id. A name given again SHALL mean the newer object from then on, and the tool SHALL
say that the name moved. A name whose object is no longer on the board SHALL be refused, and the tool SHALL say that the
object is gone. Reading the board SHALL show the name beside the id. The names SHALL NOT reach the room, the file or
the other people.

#### Scenario: A name in a later change
- **WHEN** the agent adds a text named "legend" and in a later change moves "legend"
- **THEN** the text moves, and reading the board shows "legend" beside the text's id

#### Scenario: The same drawing again after undo
- **WHEN** the agent draws an object named "legend", takes it back, draws the same list again and then changes "legend"
- **THEN** the second drawing is made, its answer says that the name moved, and the change is made to the new object

#### Scenario: One list replaces an object
- **WHEN** a list removes "server" from an earlier change, adds a new object named "server" and connects a line to "server"
- **THEN** the earlier object is gone, and the line sticks to the new one

#### Scenario: A name that is also the start of an id
- **WHEN** the agent changes "abc", which is the name of one of its objects and the start of another object's id
- **THEN** the object with the name changes, and the other stays as it is

#### Scenario: The named object was deleted
- **WHEN** Stefan deletes the agent's object "legend" and the agent then changes "legend"
- **THEN** the tool refuses it, says that the object is no longer on the board, and the board is unchanged
