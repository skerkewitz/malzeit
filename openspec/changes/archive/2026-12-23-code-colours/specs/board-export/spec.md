## ADDED Requirements

### Requirement: Colours of code in an SVG
Code in colours (see "Colours in a code block" in `formatted-text`) SHALL have the same colours and the same
background in an SVG and in a PNG as on the board.

#### Scenario: Code in colours in an SVG
- **WHEN** the user exports a note with a code block in `java` with the line `return 1;` as SVG
- **THEN** the file holds "return" and "1" as text in two colours, on the solid background
