# connectors Delta

## ADDED Requirements

### Requirement: Ends at the outline of a frame
An end that sticks to a frame SHALL stop at the outer side of the frame's outline, with or without a head, and one that comes from
inside the frame at the inner side. At the thin edge it SHALL end on the edge.

#### Scenario: An arrow to a thick outline
- **WHEN** an arrow from a rectangle sticks to the left side of a frame and the user makes the frame's outline 24 wide
- **THEN** the painted tip of the arrow is 12 units left of the frame's side
