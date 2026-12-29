# board-export Delta

## ADDED Requirements

### Requirement: Text aligned right in an exported image
An exported image SHALL show the text of a shape that is aligned right at the place it has on the board. In an SVG its lines SHALL be placed by
their right ends, so that they end there also in a program whose font is wider or narrower.

#### Scenario: Export text aligned right
- **WHEN** the user exports a rectangle whose text is aligned right as SVG and as PNG
- **THEN** in both the text ends at the right of the area for it, as on the board
