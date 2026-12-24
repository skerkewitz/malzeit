# shape-tools

## MODIFIED Requirements

### Requirement: Take back a corner or the whole drawing
While a polygon is being drawn, Backspace and Ctrl+Z SHALL take back the corner set last and change nothing else.
Escape, another tool or another shape SHALL give the drawing up; Escape with the button held SHALL give up only the
corner of that press (see `giving-up`). Enter SHALL do nothing while the corners enclose no
area.

#### Scenario: Take back the last corner
- **WHEN** a rectangle is on the board, and the user sets four corners, presses Backspace, then Ctrl+Z, sets another and presses Enter
- **THEN** the polygon has the first two corners and the one set afterwards, and the rectangle is still there

#### Scenario: Give a polygon up
- **WHEN** the user sets three corners and presses Escape
- **THEN** the board is empty, and the next click starts another polygon

#### Scenario: Too few corners
- **WHEN** the user sets two corners and presses Enter
- **THEN** nothing is added, and a third corner and Enter add a triangle

#### Scenario: Give up one corner
- **WHEN** the user has set two corners, presses the button for a third, presses Escape and lets go
- **THEN** the polygon has its two corners, and goes on with the next click
