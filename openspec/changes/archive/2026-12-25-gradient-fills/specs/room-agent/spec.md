## ADDED Requirements

### Requirement: Gradients from the tool
The tool SHALL take a gradient for the fill of a shape, with the second colour also by its name, and refuse one that malzeit cannot draw with an answer that says what one is.
A shape with a see-through colour in its gradient SHALL count as see-through in the tool's warnings.

#### Scenario: The agent draws a knob
- **WHEN** the agent adds a white ellipse with a radial gradient to grey whose centre is up and to the left
- **THEN** the people see it with that gradient

#### Scenario: A gradient that is none
- **WHEN** the agent adds a shape with a gradient of a kind that does not exist
- **THEN** nothing changes, and the answer says which kinds there are
