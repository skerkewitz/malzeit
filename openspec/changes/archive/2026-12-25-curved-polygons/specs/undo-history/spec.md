# Delta: undo-history

## MODIFIED Requirements

### Requirement: One change for a polygon
Drawing a polygon SHALL be one change, whatever the number of its corners. Moving or adding a corner, from pressing to
releasing, SHALL be one change, and so SHALL be removing one, and making one or all of them sharp or smooth, each with the ends of connectors that went along.

#### Scenario: Undo a corner
- **WHEN** the user draws a triangle, adds a corner to it and presses Ctrl+Z twice
- **THEN** it is a triangle again after the first and gone after the second

#### Scenario: Undo a smooth corner
- **WHEN** an arrow ends at a triangle, and the user makes a corner smooth and presses Ctrl+Z
- **THEN** the triangle and the arrow are as they were before
