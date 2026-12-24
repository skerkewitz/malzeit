## ADDED Requirements

### Requirement: Polygons in a file
A file SHALL hold the corners of a polygon as shares of its box, and so SHALL the clipboard, what the browser keeps, and
a room. Files are written in format version 19 or higher from then on, so that a malzeit that cannot draw polygons
refuses the file as one of a newer version. Boards of version 18 and older SHALL open as they were.

#### Scenario: A polygon comes back
- **WHEN** the user saves a board with a filled polygon with text and opens the file again
- **THEN** the polygon has the same corners, fill and text
