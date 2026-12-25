## ADDED Requirements

### Requirement: Connect dots of a shape at an angle
The connect dots of a shape at an angle SHALL be outside its turned sides. The copy a click adds SHALL have the same angle and lie in the
direction of the dot, and so SHALL Same again at the end of an arrow have the angle. Anything else picked there SHALL be upright.

#### Scenario: A copy of a shape at an angle
- **WHEN** a rectangle lies at 30° and the user clicks the connect dot at its right side
- **THEN** a rectangle at 30° is added further along that direction, with an arrow between the sides that face each other

#### Scenario: Another shape after one at an angle
- **WHEN** the user drags an arrow from a connect dot of a rectangle at 90° to the empty board and picks the ellipse
- **THEN** the ellipse is upright
