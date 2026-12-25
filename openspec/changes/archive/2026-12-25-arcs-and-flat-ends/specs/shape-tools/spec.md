## MODIFIED Requirements

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the tool is active, the tool option bar
SHALL show the shapes with a meaning (see `shape-meanings`), the six plain shapes, the
presets Square and Circle, the eight further shapes (see "More shapes") and after them the polygon and the arc, with the chosen
one pressed; picking one SHALL keep the tool active with it. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The inspector
SHALL show the same choices.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in the tool option bar
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in the tool option bar
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

## ADDED Requirements

### Requirement: Draw an arc
With the arc chosen, a drag SHALL draw a part of the ellipse that fills the dragged box, from 225° to 135° through the
top. Angles SHALL count from the top, clockwise, in degrees. The arc SHALL run clockwise from its start to its end, and all the
way round where both are the same. Without a fill it SHALL be an open line. Its box SHALL be that of the whole ellipse,
whatever its angles are.

#### Scenario: The range of a knob
- **WHEN** the user picks the arc and drags a box of 200 by 200
- **THEN** a line runs around it from the lower left over the top to the lower right, open at the bottom, and its box is 200 by 200

#### Scenario: A full ring
- **WHEN** an arc is selected and the user sets its end to the angle of its start
- **THEN** the line goes all the way round

### Requirement: Fill an arc
With a fill an arc SHALL be a pie piece, whose outline also runs along both straight sides to the middle. With a hole it SHALL
be a ring segment, whose outline goes around it along the hole too. The hole SHALL be a share of the radius from 0 to below 1, and SHALL count only with a fill.

#### Scenario: A pie piece
- **WHEN** an arc from 0° to 90° is selected and the user picks a fill
- **THEN** the upper right quarter is filled up to the middle, with an outline all the way round

#### Scenario: A ring segment
- **WHEN** the user then sets its hole to 50
- **THEN** the half near the middle is empty, and the outline runs around the rest

### Requirement: Turn a shape into an arc
Picking the arc for a selected shape SHALL turn it into one with the angles of a new arc, in the same box. Picking another shape for an arc
SHALL drop its angles, its hole and its flat ends.

#### Scenario: An ellipse becomes an arc
- **WHEN** an ellipse is selected, and the user picks Arc, sets another end and picks Ellipse and Arc again
- **THEN** it is an arc from 225° to 135° in the box of the ellipse
