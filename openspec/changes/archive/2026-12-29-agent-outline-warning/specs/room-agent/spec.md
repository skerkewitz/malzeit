## ADDED Requirements

### Requirement: Warn of an outline, a shadow or a gradient that does not count
The answer to a change SHALL warn of a shape or a frame that is drawn with a line although its outline is None, and say to give it a fill,
or to leave a shape out. It SHALL warn of a shadow or a gradient that is not drawn because the object has no fill. An object SHALL get one such
warning, which names all of this that the change brought about. What was so before the change SHALL NOT be told again.

#### Scenario: An empty shape without an outline
- **WHEN** the agent adds a rectangle with the outline None and neither a fill nor a text
- **THEN** the answer says that it is drawn with a solid outline, and to give it a fill or leave it out

#### Scenario: The last fill goes
- **WHEN** the agent takes the fill away from a shape with the outline None and no text
- **THEN** the answer says that it is drawn with a solid outline

#### Scenario: An arc with a text
- **WHEN** the agent adds an arc with a text and the outline None, and no fill
- **THEN** the answer says that it is drawn with a solid outline

#### Scenario: A frame without a fill and an outline
- **WHEN** the agent sets both the fill and the outline of a frame to None
- **THEN** the answer says that the frame is drawn with its line, and to give it a fill

#### Scenario: A shadow as well
- **WHEN** the agent adds a rectangle with the outline None and a shadow, and neither a fill nor a text
- **THEN** one warning says that it is drawn with a solid outline and without its shadow

#### Scenario: A gradient without a fill
- **WHEN** the agent adds a rectangle with a gradient and no fill
- **THEN** the answer says that the gradient is not drawn, and to give the shape a fill

#### Scenario: Moved afterwards
- **WHEN** the agent moves a shape whose outline None did not count before
- **THEN** there is no warning

## MODIFIED Requirements

### Requirement: Labels count where their words are
Where the tool warns that objects partly cover each other or run out of their frame, a shape with neither a fill nor an outline
SHALL count with the area of its words, as the tool estimates it, and not with its box. A shadow without a fill
SHALL NOT count, since it is not drawn. A shape that has no words either SHALL count whole, since its outline is drawn. When a change
gives such a shape a fill or an outline, the tool SHALL warn of what it covers since then.

#### Scenario: Labels side by side
- **WHEN** the agent adds two labels without a fill and an outline whose boxes overlap, with a clear gap between their words
- **THEN** there is no warning

#### Scenario: A label with a shadow left over
- **WHEN** the agent moves such a label, which has a shadow set, so that only its empty part lies on a box
- **THEN** there is no warning

#### Scenario: Labels on each other
- **WHEN** the agent adds two such labels whose words overlap
- **THEN** the answer says that the two partly cover each other

#### Scenario: A label across an edge
- **WHEN** the agent moves such a label so that its words lie across the edge of a box
- **THEN** the answer names the label and the box

#### Scenario: A label gets a fill
- **WHEN** only the empty part of such a label lies on a box, and the agent gives the label a fill
- **THEN** the answer says that the two partly cover each other
