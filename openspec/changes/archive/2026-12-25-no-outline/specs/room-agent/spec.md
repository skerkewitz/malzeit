## ADDED Requirements

### Requirement: Shapes without an outline from the tool
The agent SHALL be able to add shapes without an outline and to take the outline off a shape or give it back. The tool SHALL
know where a connector ends at such a shape.

#### Scenario: The agent adds an area without an outline
- **WHEN** the agent adds a rectangle with a fill and the outline none
- **THEN** the people see the fill without a line around it
