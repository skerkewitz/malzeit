## MODIFIED Requirements

### Requirement: Rotated objects in an export
A PNG and an SVG SHALL show a rotated object as the board does. The exported area SHALL go around all that shows of it.

#### Scenario: Export a rotated image
- **WHEN** an image 400 wide and 300 high is turned by 90° and exported as SVG
- **THEN** the SVG shows it on its side, higher than wide

#### Scenario: Export a label that runs upwards
- **WHEN** a text at 270° is exported as SVG
- **THEN** the SVG shows it running upwards, higher than wide

## RENAMED Requirements

- FROM: `### Requirement: Rotated images in an export`
- TO: `### Requirement: Rotated objects in an export`
