# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Groups in the inspector`
- TO: `### Requirement: Sections in the inspector`

- FROM: `### Requirement: A colour for several groups`
- TO: `### Requirement: A colour for several sections`

- FROM: `### Requirement: Collapse a group`
- TO: `### Requirement: Collapse a section`

- FROM: `### Requirement: Collapsed groups are kept`
- TO: `### Requirement: Collapsed sections are kept`

- FROM: `### Requirement: Collapse all groups`
- TO: `### Requirement: Collapse all sections`

## MODIFIED Requirements

### Requirement: Sections in the inspector
Below the position and size the inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
sections in this order: Shape (kinds, corners), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads, where stuck ends stop) and Text (colour, size, font, width of texts, alignment, fit, Markdown or
plain, long lines of code). Only sections and settings that apply SHALL show.

#### Scenario: A shape's settings in sections
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the sections Shape, Fill, Outline and Text, with the text colour in Text and the corners in Shape

#### Scenario: An arrow's settings in sections
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The sections of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline and Text for new shapes, in this order

### Requirement: A colour for several sections
With shapes selected together with connectors or pen strokes, Outline and Line SHALL be one section, Outline and
line, whose colour and width are for both. The colour of text objects SHALL be in Text when nothing else selected
takes a line colour. Where it is in Outline or Line, and for the texts of connectors, Text SHALL say that their
colour is that of the outline or the line.

#### Scenario: A shape and an arrow together
- **WHEN** a rectangle and an arrow are selected and the user picks red under Outline and line, then dashed as the line's style
- **THEN** both are red, the arrow is dashed, and the rectangle's outline stays solid

### Requirement: Collapse a section
Every section SHALL be open at first. The heading of a section with several settings SHALL be a button that collapses
and opens it with a click, Enter or Space. A section with a single setting SHALL NOT collapse. A collapsed section SHALL
hide its settings and show its main values in the heading, such as the shape's icon or the outline's colour and
width, and all of them in words in the heading's tooltip.

#### Scenario: Read a collapsed section
- **WHEN** a red rectangle with a dashed outline 6 wide is selected and Outline is collapsed
- **THEN** its heading shows red and 6, and its tooltip says red, width 6 and dashed

#### Scenario: A section of one setting
- **WHEN** the user selects a rectangle
- **THEN** Fill has no button to collapse it, and its colours stay in sight when the other sections are collapsed

#### Scenario: Collapse with the keyboard
- **WHEN** a rectangle is selected, the heading of Outline has the keyboard focus and the user presses Enter
- **THEN** Outline is collapsed, and the rectangle's text does not open

### Requirement: Collapsed sections are kept
Which sections are collapsed SHALL hold for every selection and tool and SHALL be kept in the browser; others in the
room do not see it. Outline and line SHALL be collapsed when both Outline and Line are, and collapsing or opening it
SHALL do so for both.

#### Scenario: A collapsed section stays collapsed
- **WHEN** the user collapses Text with a rectangle selected, selects another rectangle and reloads the page
- **THEN** Text is collapsed for the other rectangle and after the reload, and the other sections are open

### Requirement: Collapse all sections
In the heading, beside what is selected or the active tool, one button SHALL collapse all sections, also those that do not show now,
such as Line while a shape is selected. Once every section in sight that can collapse is collapsed, the button SHALL
offer to expand all sections instead. Without a section in sight that can collapse there SHALL be no button.

#### Scenario: Collapse all and expand all
- **WHEN** a rectangle is selected, the user presses Collapse all and then selects an arrow
- **THEN** Line and Text of the arrow are collapsed, and Expand all opens them and the sections of the rectangle

#### Scenario: Collapse the last open section
- **WHEN** an arrow is selected and the user collapses Line and then Text
- **THEN** the button offers Expand all

### Requirement: Text width in the inspector
With texts selected the inspector SHALL show the width they share in a number field in the section Text, below the font:
empty with the word "Auto" when they have none, with "Mixed" when they differ. A number typed there SHALL give all of
them that width, but not less than their text size, as one change. The quick bar SHALL NOT show it, and the text tool SHALL
NOT offer it for new texts.

#### Scenario: Type a width
- **WHEN** two texts without a width and a rectangle are selected and the user types 200 into the width of the text
- **THEN** both texts have a width of 200, the rectangle is unchanged, and Ctrl+Z takes the width from both

### Requirement: Position and size
At the top of its settings the inspector SHALL show four fields for the box around the selection: X and Y of its top left
corner, W and H, in board units, rounded to at most one decimal place. They SHALL show for every selection, belong to no
section and not collapse. They SHALL follow the objects while the user or somebody else in the room drags or resizes them.
Showing a value SHALL NOT change the object.

#### Scenario: Read the position and size
- **WHEN** a rectangle with its top left corner at (650, 200), 200 wide and 100 high, is selected
- **THEN** the fields show 650, 200, 200 and 100

#### Scenario: The fields follow a drag
- **WHEN** the user drags a selected rectangle 50 to the right and has not released it yet
- **THEN** X is 50 more

#### Scenario: Somebody else drags it
- **WHEN** Anna has a rectangle selected and Stefan drags it 100 to the right and has not released it yet
- **THEN** X on Anna's page is 100 more
