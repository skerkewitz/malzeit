## ADDED Requirements

### Requirement: Groups in the inspector
The inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
groups in this order: Shape (kinds, corners, Keep proportions), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads), Text (colour, size, alignment, fit, Markdown or plain, long lines of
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

### Requirement: A colour for several groups
With shapes selected together with connectors or pen strokes, Outline and Line SHALL be one group, Outline and
line, whose colour and width are for both. The colour of text objects SHALL be in Text when nothing else selected
takes a line colour. Where it is in Outline or Line, and for the texts of connectors, Text SHALL say that their
colour is that of the outline or the line.

#### Scenario: A shape and an arrow together
- **WHEN** a rectangle and an arrow are selected and the user picks red under Outline and line, then dashed as the line's style
- **THEN** both are red, the arrow is dashed, and the rectangle's outline stays solid

### Requirement: Collapse a group
Every group SHALL be open at first. The heading of a group with several settings SHALL be a button that collapses
and opens it with a click, Enter or Space. A group with a single setting SHALL NOT collapse. A collapsed group SHALL
hide its settings and show its main values in the heading, such as the shape's icon or the outline's colour and
width, and all of them in words in the heading's tooltip.

#### Scenario: Read a collapsed group
- **WHEN** a red rectangle with a dashed outline 6 wide is selected and Outline is collapsed
- **THEN** its heading shows red and 6, and its tooltip says red, width 6 and dashed

#### Scenario: A group of one setting
- **WHEN** the user selects a rectangle
- **THEN** Fill has no button to collapse it, and its colours stay in sight when the other groups are collapsed

#### Scenario: Collapse with the keyboard
- **WHEN** a rectangle is selected, the heading of Outline has the keyboard focus and the user presses Enter
- **THEN** Outline is collapsed, and the rectangle's text does not open

### Requirement: Collapsed groups are kept
Which groups are collapsed SHALL hold for every selection and tool and SHALL be kept in the browser; others in the
room do not see it. Outline and line SHALL be collapsed when both Outline and Line are, and collapsing or opening it
SHALL do so for both.

#### Scenario: A collapsed group stays collapsed
- **WHEN** the user collapses Text with a rectangle selected, selects another rectangle and reloads the page
- **THEN** Text is collapsed for the other rectangle and after the reload, and the other groups are open

### Requirement: Collapse all groups
Beside the title and the number of objects, one button SHALL collapse all groups, also those that do not show now,
such as Line while a shape is selected. Once every group in sight that can collapse is collapsed, the button SHALL
offer to expand all groups instead. Without a group in sight that can collapse there SHALL be no button.

#### Scenario: Collapse all and expand all
- **WHEN** a rectangle is selected, the user presses Collapse all and then selects an arrow
- **THEN** Line and Text of the arrow are collapsed, and Expand all opens them and the groups of the rectangle

#### Scenario: Collapse the last open group
- **WHEN** an arrow is selected and the user collapses Line and then Text
- **THEN** the button offers Expand all

## MODIFIED Requirements

### Requirement: Keep proportions in the inspector
When the selection holds shapes, images or notes and is not locked, the inspector SHALL show a
Keep proportions checkbox, in the group Shape where that shows, else in the group Size: ticked when all of them keep their proportions,
clear when none does, and mixed otherwise. Ticking or clearing it SHALL switch the setting for all
of them as one change, which Ctrl+Z undoes, and SHALL leave other selected objects as they are.

#### Scenario: Keep proportions for two objects
- **WHEN** a rectangle, a note and a pen stroke are selected and the user ticks Keep proportions
- **THEN** the rectangle and the note keep their proportions, nothing changes size, and Ctrl+Z switches it off for both again

#### Scenario: A pasted image
- **WHEN** the user pastes a screenshot and selects it
- **THEN** the inspector shows Keep proportions ticked

#### Scenario: Mixed
- **WHEN** a square and a rectangle are selected
- **THEN** the Keep proportions checkbox shows mixed, and ticking it makes both keep their proportions
