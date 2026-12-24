## ADDED Requirements

### Requirement: One change for a polygon
Drawing a polygon SHALL be one change, whatever the number of its corners. Moving or adding a corner, from pressing to
releasing, SHALL be one change, and so SHALL be removing one, each with the ends of connectors that went along.

#### Scenario: Undo a corner
- **WHEN** the user draws a triangle, adds a corner to it and presses Ctrl+Z twice
- **THEN** it is a triangle again after the first and gone after the second
