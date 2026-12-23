## ADDED Requirements

### Requirement: Show what a click would erase
While the pointer rests on the board with the eraser, the objects that a click there would remove SHALL
show faint, all of them where several lie there. What the eraser passes over, such as a locked object or the
inside of a shape without a fill, SHALL look as always.

#### Scenario: Point at a line before erasing
- **WHEN** the eraser is active and the user moves the pointer onto a line and away again
- **THEN** the line is faint while the pointer is on it and as before afterwards, and it is still on the board

#### Scenario: Point at what the eraser passes over
- **WHEN** the eraser is active and the user rests the pointer on the outline of a locked rectangle, and then inside a rectangle without a fill
- **THEN** both rectangles look as before
