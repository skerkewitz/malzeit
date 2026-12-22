# drawing-style Specification

## Purpose

The colour and width new objects are drawn with: a small fixed set to choose from, so that
sketches stay readable and choosing is quick.

## Requirements

### Requirement: Six colours
The inspector, the quick bar and the pen's row SHALL offer six colours: black `#1e1e1e`, red
`#e03131`, blue `#1971c2`, green `#2f9e44`, orange `#f08c00` and grey `#868e96`, where they show
line colours (see `inspector`, `quick-bar` and "A row of choices for the active tool" in
`tool-selection`), the quick bar in a menu; notes have their own colours (see `sticky-notes`).
The selected colour SHALL look selected in each. Black SHALL be selected when the page loads.

#### Scenario: Pick a colour
- **WHEN** the pen is active and the user clicks the red colour in the inspector
- **THEN** red is the selected colour, and the next object is drawn in red

#### Scenario: Only notes selected
- **WHEN** the Select tool is active and two notes are selected
- **THEN** the inspector and the quick bar show the note colours

#### Scenario: A colour from the pen's row
- **WHEN** the pen is active and the user clicks blue in its row
- **THEN** blue looks selected in the row and in the inspector, and the next stroke is blue

### Requirement: Line widths
The inspector, the quick bar and the pen's row SHALL offer the width where they show line colours:
ten stops, 1, 1.5, 2, 3, 4, 6, 8, 12, 16 and 24 canvas units, and any width from 0.5 to 50 in steps
of 0.1 (see "The width control"). 3 SHALL be the width when the page loads. Texts, notes, diagrams
and images have no width.

#### Scenario: Pick a width
- **WHEN** the line tool is active, the user picks 6 in the inspector and draws a line
- **THEN** the line is 6 canvas units wide

#### Scenario: A width from the pen's row
- **WHEN** the pen is active, the user types 1.5 into the width of its row and draws a stroke
- **THEN** the stroke is 1.5 canvas units wide, and the inspector shows 1.5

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
- **WHEN** the user picks light green, draws a diamond, presses `P`, then `O`, and draws an ellipse
- **THEN** both shapes are filled light green

### Requirement: Style applies to the selection
Picking a style while objects are selected SHALL change the selected objects and become the
style for new objects. A line colour SHALL change every selected object but notes, Mermaid
diagrams and images, a note colour every selected note. Mermaid diagrams and images SHALL keep
their look. A width SHALL change the selected strokes, connectors and shapes, a text size the
selected texts and the text in selected shapes. A fill or outline style SHALL change the selected
shapes.

#### Scenario: Recolour a selection
- **WHEN** a black rectangle and a black stroke are selected and the user picks red
- **THEN** both are red, and the next object drawn is red

#### Scenario: Thicker lines
- **WHEN** a line 1.5 wide and a text of size 24 are selected and the user picks 6
- **THEN** the line is 6 units wide and the text is still size 24

#### Scenario: A diagram in the selection
- **WHEN** a black rectangle and a Mermaid diagram are selected and the user picks red and 6
- **THEN** the rectangle is red and 6 wide, and the diagram looks as before

#### Scenario: Recolour a mixed selection
- **WHEN** a rectangle and an image are selected and the user picks red
- **THEN** the rectangle is red and the image is unchanged

#### Scenario: Fill a selection
- **WHEN** a rectangle, a cylinder and a stroke are selected and the user picks light orange and dotted
- **THEN** the rectangle and the cylinder are filled light orange with dotted outlines, and the stroke is unchanged

#### Scenario: A shape's text takes the colour
- **WHEN** a black rectangle holding "API" is selected and the user picks blue
- **THEN** the outline and the text "API" are blue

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
selected style SHALL look selected. Solid SHALL be selected when the page loads. Strokes SHALL
stay solid; connectors have line styles of their own (see "Connector line styles" in
`connectors`).

#### Scenario: Dashed ellipse
- **WHEN** the shape tool with the ellipse is active, the user picks dashed and draws an ellipse
- **THEN** the ellipse's outline is dashed

### Requirement: Connector style
A connector's start head, end head, line style and route SHALL be its connector style. Picking
one in the inspector or the quick bar SHALL change the selected connectors and leave the other
selected objects as they are, and SHALL become the style of new connectors. With nothing
selected and the connector tool active, a pick SHALL change only the style of new connectors.
A new connector SHALL be solid and straight when the page loads.

#### Scenario: Heads for the selection
- **WHEN** an arrow and a rectangle are selected and the user picks the filled circle as start head
- **THEN** the arrow has a filled circle at its start, the rectangle is unchanged, and the next connector drawn has one too

#### Scenario: Style for new connectors
- **WHEN** nothing is selected, the connector tool is active, and the user picks elbow and dashed in the inspector and draws a connector
- **THEN** the new connector is a dashed elbow

### Requirement: Text size
Text SHALL take the selected colour and a size of its own: small (16 canvas units), medium (24) or
large (36), chosen in the inspector, and in the quick bar when only texts are selected. Medium
SHALL be selected when the page loads. The width SHALL NOT change texts.

#### Scenario: Large text
- **WHEN** the width is 1.5, the user picks Large for the text tool and writes a text
- **THEN** the text is 36 canvas units high

#### Scenario: Text size in the quick bar
- **WHEN** one text of size 24 is selected and the user picks Small in the quick bar's Text size
- **THEN** the text is size 16

### Requirement: The width control
The width SHALL be a track with the ten stops, thin on the left and thick on the right, with a knob
on the width, and a field with the exact width. A click or a drag SHALL pick the nearest stop, with
Shift any width in steps of 0.1. Over the track the wheel SHALL go one stop, with Shift 0.1, and
not move the board; so SHALL the arrow keys while it has the focus. A typed width SHALL be kept
between 0.5 and 50. A width between two stops SHALL put the knob between them.

#### Scenario: Click a stop
- **WHEN** a rectangle 3 wide is selected and the user clicks the last stop of the track
- **THEN** the rectangle is 24 wide

#### Scenario: Drag with Shift
- **WHEN** a rectangle is selected and the user drags the knob with Shift held to between the stops 3 and 4
- **THEN** the rectangle's width lies between 3 and 4, in tenths

#### Scenario: The wheel
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up twice over the track
- **THEN** the rectangle is 6 wide and the board did not zoom

#### Scenario: The wheel with Shift
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel down once with Shift over the track
- **THEN** the rectangle is 2.9 wide

#### Scenario: Keys
- **WHEN** the track has the focus with 3, and the user presses the right arrow and then Shift and the left arrow
- **THEN** the width is 3.9

#### Scenario: Type a width
- **WHEN** a rectangle is selected and the user types 5 into the width's field and presses Enter, then 80
- **THEN** the rectangle is 5 wide with the knob between 4 and 6, then 50 wide

### Requirement: A width is one change
While the track is dragged, the objects SHALL show the width. One drag, one burst of the wheel or
of keys, and one typed width SHALL each be one change in the history. With objects of different
widths, the control SHALL show no knob and an empty field, and a width picked SHALL go to all.

#### Scenario: One drag, one step
- **WHEN** a rectangle 3 wide is selected, the user drags the knob over four stops and presses Ctrl+Z
- **THEN** the rectangle showed each stop while the knob passed it, and is 3 wide again after Ctrl+Z

#### Scenario: Different widths
- **WHEN** a line 1.5 wide and a rectangle 6 wide are selected
- **THEN** the width shows no knob and an empty field, and picking 4 makes both 4 wide
