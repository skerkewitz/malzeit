## ADDED Requirements

### Requirement: Code blocks in an SVG
A code block SHALL be in an SVG as on the board: its lines as SVG text in a monospaced font with their
spaces, over a background drawn as a shape. A line that is cut off on the board SHALL end at the same
place. A PNG SHALL show it as the board does.

#### Scenario: A code block in an SVG
- **WHEN** the user exports a note with a code block of the lines "if x" and "    y" as SVG
- **THEN** the file holds both lines as monospaced text, the second with its four spaces, and no backticks

#### Scenario: A cut off line in an SVG
- **WHEN** the user exports a note whose long line of code is cut off as SVG
- **THEN** the line ends at the edge of the background in the file too
