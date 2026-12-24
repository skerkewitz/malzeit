## ADDED Requirements

### Requirement: How large a text is
When the agent reads the board, the tool SHALL give the width and height of every text object, and for a shape or a note
the size its text is shrunk to when it is. It SHALL mark these as estimates, apart from the object's properties. It SHALL
work them out itself, also when nobody has the room open in a browser. What it cannot measure, such as a kind of shape it does not know,
it SHALL leave without an estimate.

#### Scenario: Reading a text
- **WHEN** the agent reads a board with a text "Quarterly plan" that has no width of its own
- **THEN** the answer has the estimated width and height of the text, and no property `w`

#### Scenario: Text shrunk in a shape and a note
- **WHEN** the agent reads a board with shapes and notes whose text is shrunk to fit, and a shape whose text fits
- **THEN** it gets about the size malzeit sets each shrunk text at, and no estimate for the shape whose text fits

#### Scenario: The estimate and the app
- **WHEN** texts in the four fonts, at several sizes, with Markdown, code and a width, are estimated by the tool and measured by the app
- **THEN** the widths differ by less than 2.5% on average, and nine in ten by at most 5%

### Requirement: Warn of what probably looks wrong
The answer to a change SHALL list what probably looks wrong now with the objects it added or changed and what they
touch: text shrunk to less than three quarters of its size in a shape or to less than 12 units in a note, text that runs out of
its shape, an object that runs out of its frame, two objects that partly cover each other, and a connector that runs through a text
without ending at its object. The change SHALL be made all the same.

#### Scenario: Text far too long for its shape
- **WHEN** the agent adds a small box named "server" with a long text
- **THEN** the box is on the board, and the answer says that the text of "server" is shrunk, and to about which size

#### Scenario: Text out of its frame
- **WHEN** the agent adds a text to a frame that is too narrow for it
- **THEN** the answer says that the text runs out of the frame, and by about how much

#### Scenario: An arrow through a heading
- **WHEN** the agent connects two boxes and a free text stands between them
- **THEN** the answer says that the connector runs through that text

#### Scenario: Moved onto something
- **WHEN** the agent moves a box so that it covers a corner of Stefan's note
- **THEN** the answer names the box and the note

### Requirement: Short warnings, the worst first
Each warning SHALL name its objects, by the agent's names where they have one, and say in one line what is wrong. There
SHALL be at most ten, the worst first, with the number of the rest. The agent SHALL be able to turn them off.

#### Scenario: More than ten
- **WHEN** a change gives twenty warnings
- **THEN** the answer has the ten worst and says that there are ten more

#### Scenario: Turned off
- **WHEN** the agent makes a change without warnings
- **THEN** the answer has none

### Requirement: Few warnings, and true ones
The tool SHALL leave out objects that lie inside another, objects of one group, handwriting, what is wrong by less than the error
of its estimates, a text that a filled object keeps clear of the connector behind it, and what a change
only recoloured. When an object covers another and something in it, or a group covers it with several parts, that SHALL be told once. A change on a board of 2000 objects
SHALL still be answered within a few seconds.

#### Scenario: Labels on a background
- **WHEN** the agent adds a large box, and on it smaller boxes and a text that lie wholly inside
- **THEN** there is no warning

#### Scenario: An icon in a group
- **WHEN** the agent adds an icon of overlapping shapes in one group
- **THEN** there is no warning

#### Scenario: A large board
- **WHEN** the agent adds a box that covers another one on a board of 2000 objects
- **THEN** the answer has that one warning, within a few seconds

### Requirement: Warn only of what a change made different
The tool SHALL not warn again of what the change left as it was: objects that keep their places to each other, such as
those in a frame that was moved, and the text of an object that was only moved.

#### Scenario: What a moved frame holds
- **WHEN** the agent moves a frame that holds overlapping notes and shrunk text, so that it covers a corner of a box outside
- **THEN** the only warning is that the frame and the box partly cover each other

### Requirement: Try a change
On request, the tool SHALL take a list of changes, check it as for a change, and say how large its texts would be and what it
would warn of, without changing the board, the agent's names or what it can take back.

#### Scenario: Try a change
- **WHEN** the agent tries a list with a text that would cover a box
- **THEN** it gets the size of the text and the warning, and Stefan's board stays as it is
