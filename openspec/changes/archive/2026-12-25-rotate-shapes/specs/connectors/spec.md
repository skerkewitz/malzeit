## MODIFIED Requirements

### Requirement: Ends at something rotated
When an object is rotated, every end stuck to it SHALL keep its place on it. Its connection points SHALL turn with it. The side an elbow leaves
by SHALL be found on the object before it turns, and the elbow SHALL leave in the direction left, right, up or down that this side points to
most; halfway between two, left or right.

#### Scenario: Rotate a connected image
- **WHEN** an arrow ends at the middle of an image's right side and the user rotates the image by 90° to the right
- **THEN** the arrow ends at the middle of its lower side on the board, which was the right one

#### Scenario: An elbow from a rotated image
- **WHEN** an elbow starts at the right connection point of an image and the image is turned by 60°
- **THEN** it leaves the image downwards

#### Scenario: An arrow at a turned shape
- **WHEN** an arrow ends at a rectangle and the user turns that by 45°
- **THEN** the arrow is drawn up to the turned outline

#### Scenario: An arrow at an arc at an angle
- **WHEN** an arrow sticks to the top of an arc that is open at the bottom, and the user turns the arc by 90°
- **THEN** the arrow ends at the right of it, on the line of the arc
