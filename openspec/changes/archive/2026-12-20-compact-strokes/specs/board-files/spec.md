## MODIFIED Requirements

### Requirement: What a file holds
A `.malzeit` file SHALL be JSON that holds a format version and every object on the board in
drawing order, with all its properties, including the ends of lines and arrows stuck to other
objects, the kind, fill, outline style and text of shapes, and the pictures of its images, each
once. The points of a pen stroke SHALL be rounded to a tenth of a canvas unit and written as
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

## REMOVED Requirements

### Requirement: Files older malzeit can open
**Reason**: Strokes are written as compact text from format version 4, which malzeit 0.2.0 and
older cannot read, and nearly every board has strokes. Writing the oldest format for the few
boards without them kept a second way of writing every board (ADR-6HRH9KN6).
**Migration**: Every board is written in the newest format; files of every older version still
open (see "Files of older malzeit"). Colleagues who still run 0.1.0 or 0.2.0 upgrade to open a
new file.

## ADDED Requirements

### Requirement: Every board in the newest format
A board SHALL be saved, copied and kept in the browser in the newest format version, whatever
it holds. A malzeit older than that format SHALL say that a newer malzeit wrote the file.

#### Scenario: Nothing new on the board
- **WHEN** the user saves a board with two notes and an arrow, and opens the file in malzeit 0.2.0
- **THEN** malzeit 0.2.0 says that a newer malzeit wrote the file

#### Scenario: Plain shapes
- **WHEN** the user saves a board with a rectangle and an ellipse, both without fill or text
- **THEN** the file holds them as shapes of those kinds, in the newest format

### Requirement: Files of older malzeit
Files saved by every older malzeit SHALL open with all their objects. Rectangles and ellipses of
malzeit 0.2.0 and older SHALL become shapes of those kinds without fill or text, and the points of
strokes saved before the newest format SHALL be rounded to a tenth of a canvas unit.

#### Scenario: An old file
- **WHEN** the user opens a file saved by malzeit 0.2.0 with a rectangle, an ellipse and an image
- **THEN** the rectangle and the ellipse are shapes of those kinds without fill or text, and can be given a fill and text

#### Scenario: An old stroke
- **WHEN** the user opens a file saved by malzeit 0.1.0 with a stroke
- **THEN** the stroke is drawn where it was, its points rounded to a tenth of a canvas unit
