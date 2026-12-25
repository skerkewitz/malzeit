## ADDED Requirements

### Requirement: Shadows in a file
The shadows of shapes and images SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 20 or higher from
then on. Objects in older files SHALL have none.

#### Scenario: Save and open shadows
- **WHEN** the user saves a board with a raised shape, a sunken image and a custom shadow and opens the file again
- **THEN** all three are as before
