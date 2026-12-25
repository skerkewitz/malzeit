## ADDED Requirements

### Requirement: Opacity in an export
A PNG and an SVG SHALL show the opacity of objects and groups as the board does, each as one picture, and marks mixed with what
is below them.

#### Scenario: A faded group in both formats
- **WHEN** a group of 40% with a white button on a black panel is exported as PNG and as SVG
- **THEN** in both the button is white with no black in it, and the panel is grey
