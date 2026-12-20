## MODIFIED Requirements

### Requirement: What a file holds
A `.malzeit` file SHALL be JSON that holds a format version and every object on the board in
drawing order, with all its properties, including the ends of lines and arrows stuck to other
objects, the kind, fill, outline style and text of shapes, and the pictures of its images, each
once. It SHALL NOT hold the view, the selection or the history.

#### Scenario: Everything comes back
- **WHEN** the user saves a board with a stroke, a red thick line, an ellipse, a text, a pink note and an arrow stuck to the note, and opens the file again
- **THEN** the board has the same objects in the same order, and the arrow still sticks to the note

#### Scenario: Images come back
- **WHEN** the user saves a board with a pasted screenshot and a copy of that image, closes the page, and opens the file in another browser
- **THEN** both images show the screenshot, and the file holds the picture once

#### Scenario: Shapes come back
- **WHEN** the user saves a board with a dashed cylinder filled light grey holding "orders" in large text that grows, and opens the file again
- **THEN** the cylinder is back with the same fill, outline, text, text size and fit

### Requirement: Files older malzeit can open
A board SHALL be saved in the format of the oldest malzeit that shows all of it: the format of
malzeit 0.1.0 for a board without images whose shapes are all rectangles and ellipses without
fill or text and with a solid outline; the format of malzeit 0.2.0 for such a board with
images; a newer format otherwise. Files saved by malzeit 0.1.0 and 0.2.0 SHALL open as before.

#### Scenario: No images
- **WHEN** the user saves a board with two notes and an arrow
- **THEN** malzeit 0.1.0 opens the file

#### Scenario: With images
- **WHEN** the user saves a board with an image and opens it in malzeit 0.1.0
- **THEN** malzeit 0.1.0 says that a newer malzeit wrote the file

#### Scenario: Plain shapes
- **WHEN** the user saves a board with a rectangle and an ellipse, both without fill or text and with solid outlines
- **THEN** malzeit 0.1.0 opens the file and shows both

#### Scenario: A new shape
- **WHEN** the user saves a board with a diamond, or with a rectangle that holds text, and opens it in malzeit 0.2.0
- **THEN** malzeit 0.2.0 says that a newer malzeit wrote the file

#### Scenario: An old file
- **WHEN** the user opens a file saved by malzeit 0.2.0 with a rectangle, an ellipse and an image
- **THEN** the rectangle and the ellipse are shapes of those kinds without fill or text, and can be given a fill and text
