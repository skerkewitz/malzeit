## ADDED Requirements

### Requirement: Arcs and flat ends from the tool
The tool SHALL take a shape `arc` with `arcStart`, `arcEnd` and `hole`, and flat ends for arcs and connectors, and refuse angles outside 0 to below
360 and holes outside 0 to below 1. It SHALL know where a connector ends at an arc.

#### Scenario: The agent draws a gauge
- **WHEN** the agent adds an arc that ends at 45 with flat ends and the text "75 %"
- **THEN** the people see it with these

#### Scenario: An arc to 360
- **WHEN** the agent adds an arc that ends at 360
- **THEN** nothing changes, and the answer says which angles there are
