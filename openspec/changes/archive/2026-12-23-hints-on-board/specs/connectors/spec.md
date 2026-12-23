## ADDED Requirements

### Requirement: Show where a start will stick
With Line or Arrow active, the object that the start would stick to SHALL be highlighted while the pointer
rests there, with the connection points and the centre of an object within 24 screen pixels, as at an end. While
the line is drawn, the object its start sticks to SHALL stay highlighted.

#### Scenario: Before the arrow is drawn
- **WHEN** the arrow tool is active and the user moves the pointer onto a rectangle and away again
- **THEN** the rectangle is highlighted with its connection points while the pointer is on it, and not afterwards

#### Scenario: While the arrow is drawn
- **WHEN** the user draws an arrow from a rectangle to the empty board and has not released yet
- **THEN** the rectangle is highlighted, and after the release it is not
