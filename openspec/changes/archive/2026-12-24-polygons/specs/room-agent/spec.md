## ADDED Requirements

### Requirement: Polygons from the tool
The tool SHALL take a shape `polygon` with `corners`, 3 to 100 pairs of shares of its box from 0 to 1, and refuse one
without them.

#### Scenario: A triangle from the tool
- **WHEN** the agent adds a polygon with the corners [0.5, 0], [1, 1] and [0, 1]
- **THEN** the board has a triangle that fills its box

#### Scenario: A polygon without corners
- **WHEN** the agent adds a polygon without `corners`
- **THEN** nothing changes, and the answer says that the corners are missing
