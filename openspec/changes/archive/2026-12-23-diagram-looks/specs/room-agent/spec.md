# room-agent Delta

## ADDED Requirements

### Requirement: Looks of diagrams from the tool
The tool SHALL take the look of a diagram as `board`, `mermaid` or `plain`, and SHALL give a new diagram without one
the look Board, as a browser does.

#### Scenario: An agent's diagram
- **WHEN** the agent adds a diagram without a look and one with the look "plain"
- **THEN** the first is drawn in the look Board and the second in Plain
