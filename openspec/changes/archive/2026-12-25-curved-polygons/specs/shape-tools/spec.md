# Delta: shape-tools

## MODIFIED Requirements

### Requirement: Draw a polygon
With the polygon chosen, each click SHALL set a corner, a sharp one, or with Alt held a smooth one (see "Smooth and sharp
corners" in `move-and-resize`). Sides SHALL join the corners in their order, straight ones between two sharp corners. A
click on the first corner, a double-click or Enter SHALL close the polygon and add it as one shape in the chosen style,
in the box around its corners.

#### Scenario: Set the corners by clicks
- **WHEN** the user picks the polygon, clicks (300, 500), (400, 300) and (500, 500), and then the first corner
- **THEN** a triangle with these corners is on the board and selected, and Select is active

#### Scenario: Close with Enter
- **WHEN** the user sets four corners and presses Enter
- **THEN** a polygon with these four corners is on the board

#### Scenario: Close with a double-click
- **WHEN** the user sets two corners and double-clicks at a third place
- **THEN** a triangle with its third corner there is on the board, and no text is open

#### Scenario: Set a smooth corner
- **WHEN** the user sets a corner, holds Alt for the click that sets the second, releases it, sets a third and presses Enter
- **THEN** the outline curves through the second corner, and the side between the other two is straight
