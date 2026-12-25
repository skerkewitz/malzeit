## ADDED Requirements

### Requirement: Shadows from the tool
The tool SHALL take a shadow for shapes and images, with the colour of a custom one also by its name, and refuse one that malzeit cannot draw with an answer that says what one is.

#### Scenario: The agent raises a button
- **WHEN** the agent adds a filled shape that is raised and one with a custom shadow in blue
- **THEN** the people see both with their shadows

#### Scenario: A shadow that is none
- **WHEN** the agent adds a shape with a shadow by a name that does not exist
- **THEN** nothing changes, and the answer says which there are
