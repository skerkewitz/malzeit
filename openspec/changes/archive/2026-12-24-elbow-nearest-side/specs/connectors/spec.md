## ADDED Requirements

### Requirement: The side an elbow leaves by
The side of its object's box nearest a stuck end SHALL be the one at the smallest distance on the board, also for an
elbow the user shaped. Of two as near, left and right SHALL win over top and bottom, and left over right. An end
halfway between two opposite sides, as every connection point is, SHALL leave by the nearer of the other two.

#### Scenario: Near the top of a wide box
- **WHEN** an elbow starts 20 below the top and 70 from the left side of a rectangle 500 wide and 80 high, and ends higher up and further right
- **THEN** it leaves the rectangle by its top

#### Scenario: The left point of a wide triangle
- **WHEN** an elbow starts at the left connection point of a triangle 400 wide and 80 high, which is nearer to the top of its box than to the left side, and ends lower and further left
- **THEN** it leaves the triangle to the left
