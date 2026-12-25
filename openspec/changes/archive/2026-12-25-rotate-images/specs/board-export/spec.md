## ADDED Requirements

### Requirement: Rotated images in an export
A PNG and an SVG SHALL show a rotated image as the board does. The exported area SHALL go around all that shows of it.

#### Scenario: Export a rotated image
- **WHEN** an image 400 wide and 300 high is turned by 90° and exported as SVG
- **THEN** the SVG shows it on its side, higher than wide
