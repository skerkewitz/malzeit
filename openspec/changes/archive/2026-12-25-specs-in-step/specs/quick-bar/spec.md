# Spec Delta

## MODIFIED Requirements

### Requirement: What the quick bar holds
The quick bar SHALL hold what "Style in the quick bar" says; the note colours for notes alone; Details and Crop (Reset while
cropping) for one image; Edit
source for one Mermaid diagram; and Delete and More always. Width, Text size and Font SHALL be buttons
that open their controls (see `drawing-style`). What they share SHALL look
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
- **THEN** the quick bar shows the line colour red, Text size, Font, Delete and More, and no width

#### Scenario: The width from the bar
- **WHEN** a rectangle 3 wide is selected and the user opens Width in its quick bar and clicks the stop 6
- **THEN** the rectangle is 6 wide, and the control stays open until Escape

### Requirement: Font in the quick bar
Beside Text size the quick bar SHALL have the button Font, with two letters in the font the texts
share. It SHALL open the four fonts, each name in its own font (see `drawing-style`).

#### Scenario: Font in the quick bar
- **WHEN** a text is selected and the user opens Font in the quick bar, points at Handwritten, presses Escape, opens it again and picks Serif
- **THEN** the text keeps its font at Escape, and is in Serif after the pick

## ADDED Requirements

### Requirement: Style in the quick bar
When the selection holds a stroke, connector or shape, the quick bar SHALL hold the line colour and the width. When it
holds a text and none of these, the bar SHALL hold the line colour, the text size and the font. Diagrams, images and
frames in the selection SHALL make no difference to this; with a note in it the bar SHALL hold none of these.

#### Scenario: A text and an image
- **WHEN** a red text and an image are selected
- **THEN** the quick bar shows the line colour red, Text size, Font, Align, Delete and More, and no width

#### Scenario: A frame and a shape
- **WHEN** a frame and a red rectangle beside it are selected
- **THEN** the quick bar shows the line colour red, the width, Align, Delete and More
