# room-agent Delta

## ADDED Requirements

### Requirement: Hidden titles from the tool
The tool SHALL take `hideTitle` for a frame, and SHALL give it when it reads one whose title is hidden. The agent SHALL find such a frame by its name.

#### Scenario: The agent hides a title
- **WHEN** the agent sets `hideTitle` for a frame and takes a picture of the frame by its name
- **THEN** the people see no tab at it, and the picture shows none
