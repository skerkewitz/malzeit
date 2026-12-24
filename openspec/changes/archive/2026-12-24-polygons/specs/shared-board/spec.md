## ADDED Requirements

### Requirement: Polygons in a room
The others in a room SHALL see a polygon while it is drawn, from its third corner on. The corners of a polygon SHALL
count as part of its place and size, so that when two people change them at the same time, one of the two changes lands
whole.

#### Scenario: Watch a polygon being drawn
- **WHEN** two people are in a room and one sets the corners of a polygon and closes it
- **THEN** the other sees it before it is closed, and afterwards has the same polygon
