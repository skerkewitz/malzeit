# Delta: board-files

## ADDED Requirements

### Requirement: Smooth corners in a file
Which corners of a polygon are smooth SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are
written in format version 20 or higher from then on. Polygons in older files SHALL keep their straight sides.

#### Scenario: Smooth corners come back
- **WHEN** the user saves a board with a polygon with a smooth and two sharp corners and opens the file again
- **THEN** the same corner is smooth
