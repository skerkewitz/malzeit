# board-export Delta

## ADDED Requirements

### Requirement: Markdown shapes and texts in an SVG
The text of a shape or text with Markdown on SHALL be in an SVG formatted and aligned as on the
board, as that of a note is (see "Markdown notes in an SVG" and "Links in an SVG"), and not cut to
the shape. A text without marks SHALL be written as with Markdown off. A PNG SHALL show both as the
board does.

#### Scenario: A Markdown shape in an SVG
- **WHEN** the user exports a rectangle with Markdown on and the text "**API**" as SVG
- **THEN** the file holds "API" as bold text centred in the rectangle, and no stars
