## MODIFIED Requirements

### Requirement: What the quick bar holds
The quick bar SHALL hold the line colours and the width when the selection holds a stroke,
connector or shape and otherwise only texts, diagrams and images; the line colours and the text
size for texts alone; the note colours for notes alone; Details and Crop (Reset while
cropping) for one image; Edit
source for one Mermaid diagram; and Delete and More always. Width and Text size SHALL be buttons
that open the width control or the sizes (see `drawing-style`). What they share SHALL look
selected.

#### Scenario: Shapes and a text
- **WHEN** a red rectangle and a red text are selected
- **THEN** the quick bar shows the line colours with red selected, the width, Align, Delete and More

#### Scenario: A rectangle and an image
- **WHEN** a red rectangle and an image are selected
- **THEN** the quick bar shows the line colours with red selected, the width, Align, Delete and More

#### Scenario: A note and a rectangle
- **WHEN** a note and a rectangle are selected
- **THEN** the quick bar shows only Align, Delete and More

#### Scenario: An image
- **WHEN** one image is selected
- **THEN** the quick bar shows Details, Crop, Delete and More

#### Scenario: A text alone
- **WHEN** one red text is selected
- **THEN** the quick bar shows the line colours with red selected, Text size, Delete and More, and no width

#### Scenario: The width from the bar
- **WHEN** a rectangle 3 wide is selected and the user opens Width in its quick bar and clicks the stop 6
- **THEN** the rectangle is 6 wide, and the control stays open until Escape
