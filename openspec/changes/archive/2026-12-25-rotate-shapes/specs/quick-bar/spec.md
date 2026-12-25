## MODIFIED Requirements

### Requirement: The quick bar and the rotate handle
The quick bar SHALL leave the rotate handle (see "Rotate by the handle" in `move-and-resize`) free, as it does the connect dots.

#### Scenario: Clear of the rotate handle
- **WHEN** the user selects an image in the middle of the board
- **THEN** the quick bar is above the image's rotate handle and does not cover it

#### Scenario: Clear of the rotate handle of a shape
- **WHEN** the user selects a rectangle in the middle of the board
- **THEN** the quick bar is above its rotate handle, which is above its upper connect dot
