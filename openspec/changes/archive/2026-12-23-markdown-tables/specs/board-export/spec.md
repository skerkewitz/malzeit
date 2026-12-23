## ADDED Requirements

### Requirement: Tables in an SVG
A table SHALL be in an SVG as on the board: its cells as SVG text, over a grid drawn as a shape, with its links
to click. A PNG SHALL show it as the board does.

#### Scenario: A table in an SVG
- **WHEN** the user exports a note with a table of the header "a" and "b" and the row "1" and "2" as SVG
- **THEN** the file holds the four texts, "a" and "b" in bold, and the grid, and no pipes
