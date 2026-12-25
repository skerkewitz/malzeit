## ADDED Requirements

### Requirement: The angle in the inspector
Below W and H the inspector SHALL show the angle of a single image, in degrees clockwise from 0 to below 360, rounded to at most one decimal
place. It SHALL follow the image while it is rotated. A typed value SHALL turn the image to that angle about its middle, as one change; whole
turns SHALL not count, so that 450 and 90 are the same, and -90 is 270. For other objects and several of them there SHALL be no angle.

#### Scenario: Type an angle
- **WHEN** an image is selected and the user types 30 into its angle and presses Enter
- **THEN** the image lies at 30°, its middle where it was, and one Ctrl+Z makes it upright

#### Scenario: More than a whole turn
- **WHEN** the user types 450 into the angle, and then -90
- **THEN** the angle shows 90, and then 270

#### Scenario: No angle for a note
- **WHEN** a note is selected
- **THEN** the inspector shows no angle

### Requirement: Position and size at an angle
For a single object at an angle that is no multiple of 90°, X and Y SHALL be the top left corner of the upright box around it, and W and H
its own width and height, which a typed value changes along its own sides, its own top left corner staying where it is. At a multiple of 90° all four SHALL be those of the
box it takes on the board.

#### Scenario: Type the width of a rotated image
- **WHEN** an image 200 wide that lies at 30° and does not keep its proportions is selected and the user types 300 into W
- **THEN** it is 300 wide along its own side, at 30°, and its own top left corner is where it was

#### Scenario: The size of an image on its side
- **WHEN** an image 400 wide and 300 high is turned by 90°
- **THEN** W shows 300 and H shows 400
