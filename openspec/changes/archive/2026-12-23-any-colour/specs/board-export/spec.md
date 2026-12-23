## ADDED Requirements

### Requirement: See-through colours in an image
A PNG and an SVG SHALL show see-through colours as the board does (see "See-through lines" in
`drawing-style`). An SVG SHALL hold the opacity apart from the colour, as programs that do not know
`#rrggbbaa` need it.

#### Scenario: A see-through arrow as SVG
- **WHEN** the user exports a thick arrow with a triangle as head in `#1971c280` as SVG
- **THEN** the drawn image has the same colour in the line, in the head and where they meet

#### Scenario: A see-through arrow as PNG
- **WHEN** the user exports a thick arrow with a triangle as head in `#1971c280` as PNG
- **THEN** the image has the same colour in the line, in the head and where they meet
