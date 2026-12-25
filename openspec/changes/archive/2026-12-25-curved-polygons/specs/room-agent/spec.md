# Delta: room-agent

## ADDED Requirements

### Requirement: Smooth corners from the tool
The tool SHALL take a list `smooth` with the places of a polygon's smooth corners in `corners`, counted from 0 in ascending order, and measure
texts and warn by the curved outline.

#### Scenario: A drop from the tool
- **WHEN** the agent adds a polygon with three corners and `smooth` with 1 and 2
- **THEN** the board shows a drop with a sharp tip

#### Scenario: Smooth corners that are no list of places
- **WHEN** the agent adds a polygon with `smooth` set to true
- **THEN** nothing changes, and the answer says what `smooth` can be
