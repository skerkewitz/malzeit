# board-files Delta

## ADDED Requirements

### Requirement: Hidden titles in a file
That the title of a frame is hidden SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 22 or
higher from then on. Frames in older files SHALL show their titles.

#### Scenario: Save and open a frame with a hidden title
- **WHEN** the user saves a board with a frame whose title is hidden and one whose title shows, and opens the file again
- **THEN** both are as before
