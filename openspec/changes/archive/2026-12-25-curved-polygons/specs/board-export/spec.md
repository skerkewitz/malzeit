# Delta: board-export

## ADDED Requirements

### Requirement: Curved sides in an export
A PNG and an SVG SHALL show the curved sides of a polygon as the board does, with the fill, and the exported area SHALL hold all of them.

#### Scenario: A curve in an SVG
- **WHEN** the user exports a filled polygon whose curves run out of its box as SVG
- **THEN** the SVG has the curves as curves, and the picture is larger than the box by what is outside
