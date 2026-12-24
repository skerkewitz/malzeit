## MODIFIED Requirements

### Requirement: A click draws no shape
A drag that moves the pointer less than 3 screen pixels SHALL NOT add a shape, a line or a frame. It SHALL be measured
from where the pointer was pressed, also when the start went from there onto a connection point. A line whose ends both go onto one
connection point SHALL NOT be added either. With the polygon a click sets a corner instead (see "Draw a polygon").

#### Scenario: Click with the rectangle tool
- **WHEN** the shape tool with the rectangle is active and the user clicks without moving
- **THEN** nothing is added to the board

#### Scenario: Click near a connection point
- **WHEN** the arrow tool is active and the user clicks inside a rectangle, 10 pixels from the middle of its right side
- **THEN** nothing is added to the board
