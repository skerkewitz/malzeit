## MODIFIED Requirements

### Requirement: Rotated objects from the tool
The tool SHALL take an `angle` for an image, a shape and a text, a number from 0 to below 360, and refuse any other. What it says about
the place of a rotated object, its words and connectors at it SHALL go by how it lies on the board. When the agent changes the words
or the size of a text at an angle and gives it no place, the text SHALL keep its own upper left corner, as in the app.

#### Scenario: Rotate an image from the tool
- **WHEN** the agent sets the `angle` of an image on the board to 90
- **THEN** the image is on its side about the same middle, and arrows stuck to it follow

#### Scenario: An angle that is none
- **WHEN** the agent sets the `angle` of an image to 360
- **THEN** nothing changes, and the answer says which angles there are

#### Scenario: A label from the tool
- **WHEN** the agent adds a text with an `angle` of 270 beside a table
- **THEN** the people see it running upwards, and `read` gives its `angle`

## RENAMED Requirements

- FROM: `### Requirement: Rotated images from the tool`
- TO: `### Requirement: Rotated objects from the tool`
