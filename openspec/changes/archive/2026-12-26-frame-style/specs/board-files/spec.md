# board-files Delta

## ADDED Requirements

### Requirement: Fills and outlines of frames in a file
The fill and the outline of a frame SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 21 or
higher from then on. Frames in older files SHALL be white with the thin edge.

#### Scenario: Save and open a styled frame
- **WHEN** the user saves a board with a frame that has a gradient and a dashed outline and one without a fill, and opens the file again
- **THEN** both are as before
