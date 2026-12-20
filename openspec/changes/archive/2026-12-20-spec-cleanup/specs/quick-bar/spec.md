## MODIFIED Requirements

### Requirement: What the quick bar holds
The quick bar SHALL hold the line colours and widths when the selection holds a stroke, line,
arrow, rectangle, ellipse or text and otherwise only such objects, diagrams and images; the note
colours when only notes are selected; Details when the selection is one image; Edit source when
it is one Mermaid diagram; and Delete always. The colour and width that the styled objects all
share SHALL look selected; diagrams and images keep their look (see `drawing-style`).

#### Scenario: Shapes and a text
- **WHEN** a red rectangle and a red text are selected
- **THEN** the quick bar shows the line colours with red selected, the widths, and Delete

#### Scenario: A rectangle and an image
- **WHEN** a red rectangle and an image are selected
- **THEN** the quick bar shows the line colours with red selected, the widths, and Delete

#### Scenario: A note and a rectangle
- **WHEN** a note and a rectangle are selected
- **THEN** the quick bar shows only Delete

#### Scenario: An image
- **WHEN** one image is selected
- **THEN** the quick bar shows Details and Delete

### Requirement: Details popover
Details SHALL open a popover with the image's details as the inspector shows them (see "Image
details" in `inspector`), with its name and description fields. The popover SHALL open beside
the selection, not over it: to the right when there is room, else to the left, else below.

#### Scenario: Open the details
- **WHEN** an image in the middle of the board is selected and the user clicks Details
- **THEN** a popover with the image's size, format and name field opens to the right of the image, and the image is not covered

#### Scenario: Name in the popover
- **WHEN** the Details popover is open and the user types "Login error", presses Backspace and then Delete
- **THEN** the image's name is "Login erro", and the image is still on the board
