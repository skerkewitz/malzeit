# drawing-style Specification

## RENAMED Requirements

- FROM: `### Requirement: Three widths`
- TO: `### Requirement: Line widths`

## MODIFIED Requirements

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Text size follows the width
**Reason**: With ten widths and free values a width no longer names a text size.
**Migration**: Texts have a size of their own (see "Text size"); texts on old boards keep theirs.
