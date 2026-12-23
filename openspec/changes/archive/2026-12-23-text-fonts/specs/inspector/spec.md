## ADDED Requirements

### Requirement: Font in the inspector
With notes, shapes, connectors or texts selected, and while the tool of one is active, the inspector SHALL show the
four fonts, each name in its own font. The one the objects share, or that of new objects, SHALL be pressed, none
when they differ. For objects without a font it SHALL say that they are in the system's.

#### Scenario: Objects in different fonts
- **WHEN** a text in Serif and a note in Mono are selected, one after the other, and then two texts in different fonts together
- **THEN** the inspector shows Serif pressed, then Mono, and then none

## MODIFIED Requirements

### Requirement: Groups in the inspector
The inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
groups in this order: Shape (kinds, corners, Keep proportions), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads), Text (colour, size, font, alignment, fit, Markdown or plain, long lines of
code) and Size (Keep proportions where the group Shape does not show). Only groups and settings that apply SHALL show.

#### Scenario: A shape's settings in groups
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the groups Shape, Fill, Outline and Text, with the text colour in Text and the corners and Keep proportions in Shape

#### Scenario: An arrow's settings in groups
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The groups of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline and Text for new shapes, in this order
