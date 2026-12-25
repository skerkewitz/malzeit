## ADDED Requirements

### Requirement: Arcs and flat ends in a file
The angles and the hole of an arc and the flat ends of arcs and connectors SHALL be saved and come back, also from the clipboard, from
the browser and in a room. Files are written in format version 20 or higher from then on. Lines in older files SHALL keep their round ends.

#### Scenario: A ring segment comes back
- **WHEN** the user saves a board with a ring segment and a line with flat ends and opens the file again
- **THEN** both are as before
