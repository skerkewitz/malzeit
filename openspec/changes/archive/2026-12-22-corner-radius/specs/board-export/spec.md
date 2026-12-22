## ADDED Requirements

### Requirement: Rounded corners in an export
A PNG and an SVG SHALL draw a rectangle with the rounded corners it has on the board, scaled to fit
as there (see "Too large a radius" in `shape-tools`).

#### Scenario: Rounded corners in an SVG
- **WHEN** the user exports a filled rectangle with a radius of 30 as SVG
- **THEN** the file draws it with round corners, its fill not reaching the corners of its box
