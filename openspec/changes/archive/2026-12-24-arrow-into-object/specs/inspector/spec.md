## ADDED Requirements

### Requirement: Where a stuck end stops in the inspector
For each end of the selected connectors that sticks to an object other than a frame, the inspector SHALL offer At the edge and
At its place, below the heads of that end, with the one the ends share looking selected. A pick SHALL change that
end of all selected connectors whose end sticks, as one change, and SHALL leave the place the end sticks to and the style of new connectors as they are.
For an end that sticks to nothing there SHALL be no such choice.

#### Scenario: Let an arrow go on into the picture
- **WHEN** an arrow from the empty board stops at the edge of an image and the user picks At its place for its end
- **THEN** the arrow is drawn to the place in the image it was aimed at, one undo takes it back to the edge, and nothing is offered for its start

#### Scenario: Arrows that differ
- **WHEN** two arrows to a rectangle are selected, one that stops at the edge and one at its place
- **THEN** neither choice looks selected, and picking At the edge lets both stop at the outline

## MODIFIED Requirements

### Requirement: Groups in the inspector
The inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
groups in this order: Shape (kinds, corners, Keep proportions), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads, where stuck ends stop), Text (colour, size, font, alignment, fit, Markdown or plain, long lines of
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
