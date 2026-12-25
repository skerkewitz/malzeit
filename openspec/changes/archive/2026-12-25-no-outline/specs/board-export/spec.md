## ADDED Requirements

### Requirement: Shapes without an outline in an export
A PNG and an SVG SHALL show a shape without an outline as the board does, without a line, in a picture that is no larger for
one.

#### Scenario: An area without an outline in an SVG
- **WHEN** the user exports a light red ellipse without an outline and with the text "ok?" as SVG
- **THEN** the file draws the ellipse light red without a stroke, and holds "ok?" as text

#### Scenario: An area without an outline in a PNG
- **WHEN** the user exports a light blue rectangle without an outline, whose colour is red, as PNG
- **THEN** the picture shows the light blue area and nothing red
