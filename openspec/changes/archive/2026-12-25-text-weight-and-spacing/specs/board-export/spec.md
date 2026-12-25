## ADDED Requirements

### Requirement: Weights and letter spacing in an export
A PNG and an SVG SHALL show the weight and the letter spacing of texts and shapes as the board does. In an SVG they SHALL
be properties of the SVG text, which stays one text for each line or piece.

#### Scenario: A spaced title in an SVG
- **WHEN** the user exports a shape whose centred semibold text "TITLE" has a letter spacing of 50%
- **THEN** the SVG holds "TITLE" as one text in weight 600, as wide as on the board and in the middle of the shape
