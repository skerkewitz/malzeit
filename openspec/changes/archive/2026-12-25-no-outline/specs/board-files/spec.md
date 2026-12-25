## ADDED Requirements

### Requirement: Shapes without an outline in a file
That a shape has no outline SHALL be saved and come back, also from the clipboard, from the browser and in a room, together
with the colour and the width it keeps. Files are written in format version 20 or higher from then on, so that a malzeit
that knows no such shapes says that the file is from a newer version. Shapes in older files SHALL keep their outlines.

#### Scenario: A shape without an outline in a file
- **WHEN** the user saves a board with a filled shape without an outline and opens the file again
- **THEN** the shape has no outline, and with Solid it has the colour and width from before
