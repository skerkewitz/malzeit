## MODIFIED Requirements

### Requirement: Groups in the inspector
The inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
groups in this order: Shape (kinds, corners, Keep proportions), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads), Text (colour, size, font, width of texts, alignment, fit, Markdown or plain,
long lines of code) and Size (Keep proportions where the group Shape does not show). Only groups and settings that apply SHALL show.

#### Scenario: A shape's settings in groups
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the groups Shape, Fill, Outline and Text, with the text colour in Text and the corners and Keep proportions in Shape

#### Scenario: An arrow's settings in groups
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The groups of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline and Text for new shapes, in this order

### Requirement: Long lines of code in the inspector
Below the Markdown switch the inspector SHALL show for the selected notes, shapes, connectors and texts with a width whether
long lines of code wrap (see "Long lines of code" in `formatted-text`), as two buttons, Wrap and Cut off,
while one of them shows a code block. The one they share SHALL be pressed, and neither when they differ.
The quick bar SHALL NOT show it.

#### Scenario: The switch for long lines
- **WHEN** the user selects a note without a code block, and then two notes with one, of which one cuts its lines off
- **THEN** the inspector shows no Wrap and Cut off for the first, and for the two both with neither pressed, and picking Cut off sets both notes

## ADDED Requirements

### Requirement: Text width in the inspector
With texts selected the inspector SHALL show the width they share in a number field in the group Text, below the font:
empty with the word "Auto" when they have none, with "Mixed" when they differ. A number typed there SHALL give all of
them that width, but not less than their text size, as one change. The quick bar SHALL NOT show it, and the text tool SHALL
NOT offer it for new texts.

#### Scenario: Type a width
- **WHEN** two texts without a width and a rectangle are selected and the user types 200 into the width of the text
- **THEN** both texts have a width of 200, the rectangle is unchanged, and Ctrl+Z takes the width from both

### Requirement: Take the width away in the inspector
A button beside the text width SHALL take the width away from all selected texts as one change. It SHALL be disabled
when none has one.

#### Scenario: Take the width away in the inspector
- **WHEN** a text with a width is selected and the user presses the button beside the field
- **THEN** the text's lines break only where typed, the field shows "Auto", and the button is disabled
