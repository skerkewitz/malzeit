## ADDED Requirements

### Requirement: Fill colours
The inspector and the quick bar SHALL offer, where they show a shape's style, no fill and six
light fills: white `#ffffff`, light grey `#f1f3f5`, light red `#ffe3e3`, light blue `#d0ebff`,
light green `#d3f9d8` and light orange `#ffe8cc`. The selected fill SHALL look selected. No fill
SHALL be selected when the page loads. A shape SHALL draw any fill colour it holds, also one with
transparency that the page does not offer, written as `#rrggbb` or `#rrggbbaa`.

#### Scenario: Pick a fill
- **WHEN** the shape tool is active and the user clicks light blue in the inspector and draws a rectangle
- **THEN** the rectangle is filled light blue

#### Scenario: A fill from elsewhere
- **WHEN** the user opens a file with a rectangle whose fill is `#1971c240`
- **THEN** the rectangle is filled a transparent blue, and no fill looks selected when it is selected

### Requirement: Outline styles
The inspector and the quick bar SHALL offer, where they show a shape's style, three outline
styles: solid, dashed and dotted. Dashes and dots SHALL scale with the shape's width. The
selected style SHALL look selected. Solid SHALL be selected when the page loads. Strokes, lines
and arrows SHALL stay solid.

#### Scenario: Dashed ellipse
- **WHEN** the shape tool with the ellipse is active, the user picks dashed and draws an ellipse
- **THEN** the ellipse's outline is dashed

## MODIFIED Requirements

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool, and the selected fill and outline style to every shape drawn after
they were chosen. They SHALL NOT change objects already on the board, except selected ones (see
"Style applies to the selection"), and SHALL stay selected when the user switches tools, also
through the note tool and back.

#### Scenario: Change colour after drawing
- **WHEN** the user draws a rectangle in black and then picks blue
- **THEN** the rectangle stays black, and the next object is blue

#### Scenario: Switch tools
- **WHEN** the user picks green with the pen and then switches to the shape tool with the ellipse
- **THEN** green is still selected and the ellipse is drawn in green

#### Scenario: Fill stays for the next shape
- **WHEN** the user picks light green, draws a diamond, presses `P`, then `R`, and draws a rectangle
- **THEN** both shapes are filled light green

### Requirement: Style applies to the selection
Picking a style while objects are selected SHALL change the selected objects and become the
style for new objects. A line colour SHALL change every selected object but notes and Mermaid
diagrams, a note colour every selected note. Mermaid diagrams SHALL keep their look. A width
SHALL change the selected strokes, lines, arrows and shapes, and set the size of selected texts
as for new text. A fill or outline style SHALL change the selected shapes.

#### Scenario: Recolour a selection
- **WHEN** a black rectangle and a black stroke are selected and the user picks red
- **THEN** both are red, and the next object drawn is red

#### Scenario: Thicker lines
- **WHEN** a thin line and a text of size 16 are selected and the user picks thick
- **THEN** the line is 6 units wide and the text is size 36

#### Scenario: A diagram in the selection
- **WHEN** a black rectangle and a Mermaid diagram are selected and the user picks red and thick
- **THEN** the rectangle is red and thick, and the diagram looks as before

#### Scenario: Fill a selection
- **WHEN** a rectangle, a cylinder and a stroke are selected and the user picks light orange and dotted
- **THEN** the rectangle and the cylinder are filled light orange with dotted outlines, and the stroke is unchanged

#### Scenario: A shape's text takes the colour
- **WHEN** a black rectangle holding "API" is selected and the user picks blue
- **THEN** the outline and the text "API" are blue
