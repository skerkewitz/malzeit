## ADDED Requirements

### Requirement: Labels count where their words are
Where the tool warns that objects partly cover each other or run out of their frame, a shape with neither a fill nor an outline
SHALL count with the area of its words, as the tool estimates it, and not with its box. A shadow without a fill
SHALL NOT count, since it is not drawn. A shape that has no words either SHALL count whole, since its outline is drawn. When a change
gives such a shape a fill or an outline, the tool SHALL warn of what it covers since then.

#### Scenario: Labels side by side
- **WHEN** the agent adds two labels without a fill and an outline whose boxes overlap, with a clear gap between their words
- **THEN** there is no warning

#### Scenario: A label with a shadow left over
- **WHEN** only the empty part of such a label, which has a shadow set, lies on a box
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
