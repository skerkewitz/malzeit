## MODIFIED Requirements

### Requirement: Ends that stick
A connector's end given only an object SHALL stick to the middle of the side of that object that faces the other end.
An end given an object and a place on it SHALL stick to that place. An end SHALL stop at the outline of the object, or at its place when the agent
says so (see "Ends at their place" in `connectors`).

#### Scenario: Side by side
- **WHEN** the agent connects a box to a box on its right, naming only the two boxes
- **THEN** the arrow runs from the middle of the first box's right side to the middle of the second's left side

#### Scenario: The agent points into a picture
- **WHEN** the agent adds an arrow whose end names an image, a place on it and that it ends there
- **THEN** everyone in the room sees the arrow's head at that place in the image
