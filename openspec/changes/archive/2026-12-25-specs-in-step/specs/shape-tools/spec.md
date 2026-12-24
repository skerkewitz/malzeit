# Spec Delta

## MODIFIED Requirements

### Requirement: Six shapes
Each of the six plain shapes of the shape tool SHALL fill the box spanned by the drag: a
rectangle; an ellipse touching the box's four sides; a diamond with its corners at the middles of
the box's sides; a rounded box, a rectangle whose corners start with a radius of 16 canvas units
whatever its size; a cylinder, upright, with an elliptic top and bottom; and a cloud, a closed
outline of bulges. A rounded box SHALL be a rectangle like any other.

#### Scenario: Diamond
- **WHEN** the shape tool with the diamond is active and the user drags from (100, 100) to (300, 200)
- **THEN** a diamond with corners at (200, 100), (300, 150), (200, 200) and (100, 150) is on the board

#### Scenario: Cylinder
- **WHEN** the shape tool with the cylinder is active and the user drags a box
- **THEN** an upright cylinder that fills the box is on the board

#### Scenario: A rounded box is a rectangle
- **WHEN** the shape tool with the rounded box is active and the user drags a box 300 wide and 60 high
- **THEN** a rectangle with a radius of 16 on all four corners is on the board
