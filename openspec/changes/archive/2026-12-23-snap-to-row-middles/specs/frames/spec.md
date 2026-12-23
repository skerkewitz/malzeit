## ADDED Requirements

### Requirement: Snap to the middles of columns and rows
The middle of what is moved in a frame, and a loose end of a connector, SHALL snap to the middle of the
visible part of a column or row as edges do to its edges; the nearer of edge and middle SHALL win. A
middle SHALL also win over an object that is farther away. A thin line across the frame SHALL show while
something lies on a middle. Shapes being drawn or resized SHALL not snap to middles.

#### Scenario: Centre in a row
- **WHEN** a frame from y 0 to 300 has 3 stretched rows without gutter and margin, and the user drags a rectangle 40 high in it so that its middle comes to 154
- **THEN** its middle is at 150, and a line shows across the frame until the button is released

#### Scenario: A neighbour off the middle
- **WHEN** in the same frame a rectangle has its middle at 155, and the user drags another so that its middle comes to 151
- **THEN** its middle is at 150

#### Scenario: A line along a lane
- **WHEN** in the same frame the user draws an arrow from a place at y 147 to one at y 154, both on nothing
- **THEN** both its ends are at 150

#### Scenario: Shapes are not drawn to middles
- **WHEN** in the same frame the user draws a rectangle that ends at y 153
- **THEN** it ends at 153
