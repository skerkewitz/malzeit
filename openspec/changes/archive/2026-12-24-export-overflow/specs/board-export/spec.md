## MODIFIED Requirements

### Requirement: Crop
The image SHALL cover everything that is drawn of the exported objects, and at least the box a selection of them shows, widened by 24 board
units on every side: also text that runs out of a shape, the width of lines, heads, texts of connectors, titles of
frames and shadows of notes. Text the board cuts off SHALL be cut off in the image too. PNG, SVG and the
copied image SHALL cover the same, and nothing of the rest of the board SHALL be in it.

#### Scenario: A single rectangle
- **WHEN** the board has only a rectangle 200 wide and 100 high with a line 3 wide and the user downloads an SVG
- **THEN** the image is 251 by 151 board units, with the outer edge of the rectangle's line 24 units from each edge

#### Scenario: Text that runs out of a shape
- **WHEN** a rectangle 200 wide and 60 high with the text fit Overflow has eight lines of text, and the user downloads it as PNG and as SVG
- **THEN** both images show all eight lines, with at least 24 units above the first and below the last

#### Scenario: A thick line
- **WHEN** the user exports a horizontal line 50 wide as SVG
- **THEN** the image is 98 units high, with the whole width of the line in it

#### Scenario: A frame at the top of the image
- **WHEN** the user exports a frame with a name
- **THEN** the image has 24 units of space above the name

#### Scenario: Objects without lines
- **WHEN** the board has only an image 200 wide and 100 high and the user downloads an SVG
- **THEN** the image is 248 by 148 board units

### Requirement: PNG
A PNG SHALL show the objects as the board draws them, at two pixels per board unit. When that
would make the longer side of the image more than 8192 pixels, the image SHALL be scaled down
so that its longer side is 8192 pixels.

#### Scenario: Size
- **WHEN** the user downloads a PNG of a rectangle 200 wide and 100 high with a line 3 wide
- **THEN** the image is 502 by 302 pixels

#### Scenario: A very large board
- **WHEN** the board has strokes 10000 units apart and the user downloads a PNG
- **THEN** the longer side of the image is 8192 pixels and both strokes are in it
