# room-agent Delta

## ADDED Requirements

### Requirement: Fills and outlines of frames from the tool
The tool SHALL take the fill, the gradient and the outline of a frame as those of a shape, with `none` as the fill for no fill, and SHALL know where a connector ends at a thick outline. A frame that is
added without them SHALL be white with the thin edge.

#### Scenario: The agent adds a dark frame
- **WHEN** the agent adds a frame with a dark fill and a dashed outline
- **THEN** the people see it so, and a picture the agent takes shows it
