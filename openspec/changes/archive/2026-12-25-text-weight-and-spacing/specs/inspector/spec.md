## MODIFIED Requirements

### Requirement: Sections in the inspector
Below the position and size the inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
sections in this order: Shape (kinds, corners), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads, where stuck ends stop) and Text (colour, size, font, weight, letter
spacing, width of texts, alignment, fit, Markdown or plain, long lines of code). Only sections and settings that apply SHALL show.

#### Scenario: A shape's settings in sections
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the sections Shape, Fill, Outline and Text, with the text colour in Text and the corners in Shape

#### Scenario: An arrow's settings in sections
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The sections of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline and Text for new shapes, in this order

## ADDED Requirements

### Requirement: Weight and letter spacing in the inspector
With texts or shapes selected, and while the text or shape tool is active, the inspector SHALL show below the font the
three weights, and below them the letter spacing as a number in percent of the text size, which the arrow keys change by 1.
What the objects share, or that of new objects, SHALL be pressed or shown; when they differ, nothing SHALL be pressed and
the field SHALL say "Mixed". A number outside -5 to 50 SHALL become the nearest one inside. The quick bar SHALL show neither.

#### Scenario: Type a letter spacing
- **WHEN** a text is selected and the user types 12 into the letter spacing, and then 80
- **THEN** the text has 12% and then 50%, each as one change

#### Scenario: Weights that differ
- **WHEN** a semibold text with a letter spacing of 10% and a regular shape without one are selected
- **THEN** no weight is pressed and the letter spacing says "Mixed", and picking Medium makes both medium

#### Scenario: Where there is no weight
- **WHEN** only a note, or only an arrow, is selected
- **THEN** the inspector shows neither weights nor a letter spacing
