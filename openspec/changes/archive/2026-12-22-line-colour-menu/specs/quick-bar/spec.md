## ADDED Requirements

### Requirement: The line colour in the quick bar
The quick bar's line colour SHALL be one button that shows the colour the objects share as a
ring, a neutral ring when they differ, and names the colour in its tooltip. It SHALL follow
directly after the fill, which shows a filled swatch. The note colours SHALL stay side by side,
a button each.

#### Scenario: Fill and line colour alike
- **WHEN** a rectangle drawn in blue with a light blue fill is selected
- **THEN** the fill button shows a filled light blue square and the line colour button a blue ring with no fill inside

#### Scenario: Note colours in the bar
- **WHEN** one note is selected
- **THEN** the quick bar shows the six note colours side by side, Delete and More, and no Line colour button

### Requirement: The line colour menu
The line colour button SHALL open the six line colours (see "Six colours" in `drawing-style`)
with their names in a small menu below it, or above it when there is no room below, with the
shared colour marked. The menu SHALL close after a pick, on Escape and on a press outside.

#### Scenario: The line colour menu
- **WHEN** a red rectangle and a blue stroke are selected and the user opens Line colour in their quick bar
- **THEN** the button's tooltip says Mixed, and a menu shows black, red, blue, green, orange and grey with their names and none of them marked

#### Scenario: The menu at the bottom
- **WHEN** a rectangle at the bottom edge of the board is selected and the user opens Line colour in its quick bar
- **THEN** the menu opens above the button and is wholly inside the window

## MODIFIED Requirements

### Requirement: What the quick bar holds
The quick bar SHALL hold the line colour and the width when the selection holds a stroke,
connector or shape and otherwise only texts, diagrams and images; the line colour and the text
size for texts alone; the note colours for notes alone; Details and Crop (Reset while
cropping) for one image; Edit
source for one Mermaid diagram; and Delete and More always. Width and Text size SHALL be buttons
that open the width control or the sizes (see `drawing-style`). What they share SHALL look
selected.

#### Scenario: Shapes and a text
- **WHEN** a red rectangle and a red text are selected
- **THEN** the quick bar shows the line colour red, the width, Align, Delete and More

#### Scenario: A rectangle and an image
- **WHEN** a red rectangle and an image are selected
- **THEN** the quick bar shows the line colour red, the width, Align, Delete and More

#### Scenario: A note and a rectangle
- **WHEN** a note and a rectangle are selected
- **THEN** the quick bar shows only Align, Delete and More

#### Scenario: An image
- **WHEN** one image is selected
- **THEN** the quick bar shows Details, Crop, Delete and More

#### Scenario: A text alone
- **WHEN** one red text is selected
- **THEN** the quick bar shows the line colour red, Text size, Delete and More, and no width

#### Scenario: The width from the bar
- **WHEN** a rectangle 3 wide is selected and the user opens Width in its quick bar and clicks the stop 6
- **THEN** the rectangle is 6 wide, and the control stays open until Escape

### Requirement: Changes from the quick bar
A colour or width picked in the quick bar SHALL change the selected objects as described in
"Style applies to the selection" (`drawing-style`) and SHALL become the style for new objects.
Delete SHALL remove the objects as the Delete key does. Edit source SHALL open the source editor
(see `mermaid-diagrams`).

#### Scenario: Recolour from the quick bar
- **WHEN** a black rectangle is selected and the user picks blue from Line colour in its quick bar
- **THEN** the rectangle is blue, the menu is closed, and the next object drawn is blue

#### Scenario: Delete from the quick bar
- **WHEN** a rectangle is selected and the user clicks Delete in its quick bar, then presses Ctrl+Z
- **THEN** the rectangle is gone, then back

### Requirement: Shapes in the quick bar
When the selection holds only shapes, the quick bar SHALL also hold the shape kind and the fill,
each as a button that shows the selected shapes' common value and opens the choices in a small
menu below the button, which closes after a pick (see "Choose the shape" in `shape-tools` and
"Fill colours" in `drawing-style`). A choice SHALL change the selected shapes and
become the style for new shapes.

#### Scenario: Two shapes
- **WHEN** a rectangle and a diamond with a light blue fill are selected
- **THEN** the quick bar shows the kind with no kind selected, the fill light blue, the line colour, the widths, Align and Delete

#### Scenario: Fill from the quick bar
- **WHEN** a rectangle without a fill is selected and the user picks light green from the quick bar's fill
- **THEN** the rectangle is filled light green, and the next shape drawn is too

#### Scenario: A shape and a stroke
- **WHEN** a rectangle and a stroke are selected
- **THEN** the quick bar shows the line colour, the widths, Align and Delete, and no kind or fill

### Requirement: Connectors in the quick bar
When the selection holds only connectors, the quick bar SHALL also hold the start head, the
route and the end head, each as a button that shows the connectors' common value and opens the
choices in a small menu below the button, which closes after a pick (see "Connector style" in
`drawing-style`). The line style SHALL be only in the inspector.

#### Scenario: Two arrows
- **WHEN** a straight arrow and a curved arrow are selected
- **THEN** the quick bar shows the start head none, the route with none selected, the end head an open arrow, the line colour, the widths, and Delete

#### Scenario: End head from the quick bar
- **WHEN** a line is selected and the user picks the filled triangle from the quick bar's end head
- **THEN** the line ends in a filled triangle

#### Scenario: A connector and a rectangle
- **WHEN** an arrow and a rectangle are selected
- **THEN** the quick bar shows the line colour, the widths and Delete, and no heads or route
