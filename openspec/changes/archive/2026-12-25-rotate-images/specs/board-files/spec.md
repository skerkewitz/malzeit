## ADDED Requirements

### Requirement: Angles in a file
A file SHALL hold the angle of an image that is rotated, and so SHALL the clipboard, what the browser keeps, and a room. Its position and
size SHALL be those before it was turned. Files are written in format version 20 or higher from then on. Boards of version 19 and older SHALL
open as they were.

#### Scenario: A rotated image comes back
- **WHEN** the user saves a board with an image at 30° and opens the file again
- **THEN** the image lies at 30° in the same place
