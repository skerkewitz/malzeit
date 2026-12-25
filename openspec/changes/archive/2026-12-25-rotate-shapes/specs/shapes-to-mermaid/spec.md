## ADDED Requirements

### Requirement: Shapes at an angle in a flowchart
Convert to Mermaid SHALL take a shape at an angle as the upright one, as Mermaid has no angles.

#### Scenario: Convert a turned diamond
- **WHEN** the user converts a decision at 90° and a step with an arrow between them to Mermaid
- **THEN** the diagram has the same source as with both upright
