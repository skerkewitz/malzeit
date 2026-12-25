## ADDED Requirements

### Requirement: Shadows in the inspector
While shapes or images are selected or the shape tool is active, the section Shadow SHALL offer None, Raised, Sunken and Custom…. While one of the shadows is custom, it SHALL also show the
offset to the right and down, the blur, the colour with its opacity, and Outside or Inside.
While no fill lets a shadow be seen, the section SHALL say so.

#### Scenario: The settings of a custom shadow
- **WHEN** a raised shape is selected and the user picks Custom…
- **THEN** the offset, blur, colour and side appear, which were not there before

#### Scenario: A shadow without a fill
- **WHEN** the user picks Raised for a shape without a fill
- **THEN** the section says that the shadow shows once the shape has a fill

### Requirement: Shadows of several objects
What the shadows of the selected objects do not share SHALL show as "Mixed" or with nothing selected. A setting of a custom shadow SHALL change custom shadows only, and a number past a
limit SHALL be taken as that limit.

#### Scenario: Shadows that differ
- **WHEN** a raised shape and one with a custom shadow are selected and the user types 20 as the blur
- **THEN** none of the four was shown as chosen, the custom shadow has a blur of 20, and the other shape is still raised

## MODIFIED Requirements

### Requirement: Sections in the inspector
Below the position and size the inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
sections in this order: Shape (kinds, corners), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads, where stuck ends stop), Shadow and Text (colour, size, font, weight, letter
spacing, width of texts, alignment, fit, Markdown or plain, long lines of code). Only sections and settings that apply SHALL show.

#### Scenario: A shape's settings in sections
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the sections Shape, Fill, Outline, Shadow and Text, with the text colour in Text and the corners in Shape

#### Scenario: An arrow's settings in sections
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The sections of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline, Shadow and Text for new shapes, in this order
