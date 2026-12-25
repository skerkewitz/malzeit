## ADDED Requirements

### Requirement: Rotated images from the tool
The tool SHALL take an `angle` for an image, a number from 0 to below 360, and refuse any other. What it says about
the place of a rotated image and about connectors at it SHALL go by how it lies on the board.

#### Scenario: Rotate an image from the tool
- **WHEN** the agent sets the `angle` of an image on the board to 90
- **THEN** the image is on its side about the same middle, and arrows stuck to it follow

#### Scenario: An angle that is none
- **WHEN** the agent sets the `angle` of an image to 360
- **THEN** nothing changes, and the answer says which angles there are
