## ADDED Requirements

### Requirement: Polygons in an export
A PNG and an SVG SHALL show a polygon as the board does. Where its sides cross each other, a part SHALL be filled when a
line from there to the outside crosses an odd number of sides, and a click there SHALL hit it only then.

#### Scenario: A star that crosses itself
- **WHEN** the user draws a five-pointed star in one line with a fill and exports it as SVG
- **THEN** its points are filled and its middle is empty, on the board and in the SVG
