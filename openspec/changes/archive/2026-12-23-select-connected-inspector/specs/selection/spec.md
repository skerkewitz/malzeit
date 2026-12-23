## MODIFIED Requirements

### Requirement: Select connected
Select connected SHALL add to the selection every object that connectors link to it, directly or through other
objects, whichever way their heads point, and the connectors themselves, and make the Select tool
active. Only an end that sticks to an object links it. The board SHALL NOT change. The command has no
key; it is in the quick bar's More menu and in the inspector (see `quick-bar` and `inspector`).

#### Scenario: A whole diagram
- **WHEN** arrows go from a rectangle to a second and from a third to the second, another rectangle lies between them unconnected, and the user selects the first and chooses Select connected
- **THEN** the three rectangles and both arrows are selected, and the one between them is not

#### Scenario: Two diagrams
- **WHEN** one rectangle of each of two diagrams is selected and the user chooses Select connected
- **THEN** both diagrams are selected

### Requirement: Where Select connected ends
A group SHALL count as one object, also when only a part of it was selected. Locked objects SHALL stay
out, and the search SHALL NOT go on past them. A frame that a connector sticks to SHALL be selected, and
the search SHALL go on through the other connectors that stick to it, but not through what is in it.

#### Scenario: A group in the diagram
- **WHEN** an arrow goes from a rectangle to one of two grouped notes, another from the second note to an ellipse, and the user selects the rectangle and chooses Select connected
- **THEN** all four objects and both arrows are selected

#### Scenario: A locked object in between
- **WHEN** arrows go from a rectangle to a locked one and from there to a third, and the user selects the first and chooses Select connected
- **THEN** the first rectangle and its arrow are selected, and nothing else is

#### Scenario: An arrow to a frame
- **WHEN** an arrow goes from a rectangle to a frame that holds a note, and the user selects the rectangle and chooses Select connected
- **THEN** the rectangle, the arrow and the frame are selected, and the note is not
