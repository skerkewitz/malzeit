## ADDED Requirements

### Requirement: The width of a text on its side
For a text at 90° or 270° H SHALL be the length of its lines, and a value typed there SHALL set where they wrap, as W does for a text at any other angle.

#### Scenario: Wrap a text on its side
- **WHEN** a text at 270° is selected and the user types half its height into H
- **THEN** its lines wrap at that length, and its size stays

## MODIFIED Requirements

### Requirement: The angle in the inspector
Below W and H the inspector SHALL show the angle of a single image, shape or text, in degrees clockwise from 0 to below 360, rounded to at most one decimal
place. It SHALL follow the object while it is rotated. A typed value SHALL turn the object to that angle about its middle, as one change; whole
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

#### Scenario: Type the angle of a shape
- **WHEN** a shape is selected and the user types 37.5 into its angle and presses Enter
- **THEN** the shape lies at 37.5°, its middle where it was
