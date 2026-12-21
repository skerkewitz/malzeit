# board-files Delta

## MODIFIED Requirements

### Requirement: What a file holds
A `.malzeit` file SHALL be JSON that holds a format version and every object on the board in
drawing order, with all its properties, including the ends of lines and arrows stuck to other
objects, the kind, fill, outline style and text of shapes, the pictures of its images, each
once, and its groups, locks and places in the drawing order. The points of a pen stroke SHALL be rounded to a tenth of a canvas unit and written as
compact text. It SHALL NOT hold the view, the selection or the history.

#### Scenario: Everything comes back
- **WHEN** the user saves a board with a stroke, a red thick line, an ellipse, a text, a pink note and an arrow stuck to the note, and opens the file again
- **THEN** the board has the same objects in the same order, and the arrow still sticks to the note

#### Scenario: Images come back
- **WHEN** the user saves a board with a pasted screenshot and a copy of that image, closes the page, and opens the file in another browser
- **THEN** both images show the screenshot, and the file holds the picture once

#### Scenario: Shapes come back
- **WHEN** the user saves a board with a dashed cylinder filled light grey holding "orders" in large text that grows, and opens the file again
- **THEN** the cylinder is back with the same fill, outline, text, text size and fit

#### Scenario: Strokes take little room
- **WHEN** the user saves a board of nine 4K screens full of handwriting, about 4,000 objects and 700,000 pen points
- **THEN** the file is smaller than 4 MB, and opened again it shows every stroke where it was

#### Scenario: Arranging comes back
- **WHEN** the user saves a board with a group, a locked note and a rectangle brought to the front, and opens the file again
- **THEN** the group is one, the note is locked, and the rectangle is in front
