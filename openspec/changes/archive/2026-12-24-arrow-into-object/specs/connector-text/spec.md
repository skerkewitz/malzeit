## MODIFIED Requirements

### Requirement: Texts at the ends stand beside the line
The text at an end SHALL stand beside the line near that end, without a gap in the line, clear of the
arrow head and of the object the end sticks to (of its outline only, where the end is drawn at its place inside), above a horizontal line and to the right of a
vertical one where there is room. It SHALL NOT be dragged.

#### Scenario: Clear of the box and the head
- **WHEN** an arrow between two rectangles carries "1" at its start and "n" at its end
- **THEN** "1" and "n" stand above the line, outside both rectangles, and "n" does not touch the head

#### Scenario: Beside an end inside an object
- **WHEN** an arrow is drawn to its place well inside a large rectangle and carries "here" at its end
- **THEN** "here" stands beside the line near the head, inside the rectangle
