## ADDED Requirements

### Requirement: Marks from the tool
The agent SHALL be able to add strokes of the highlighter and to change them, with the names yellow, green, blue, purple,
pink and orange for the highlighter's colours. Without a colour and a width such a stroke SHALL be yellow and 24 wide.

#### Scenario: The agent marks a text
- **WHEN** the agent adds a stroke with `highlight` and no colour or width
- **THEN** the people see a yellow mark 24 units wide that mixes with what is below it
