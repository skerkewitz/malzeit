## ADDED Requirements

### Requirement: Texts with a width in an export
An exported PNG or SVG SHALL show a text with a width on the same lines as the board, and an export of the whole board
SHALL reach to the edge of that width.

#### Scenario: Export a wrapped caption
- **WHEN** the board has only a text with a width that wraps into three lines, and the user exports it as SVG
- **THEN** the SVG shows the same three lines one below the other
