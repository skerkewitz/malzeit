## ADDED Requirements

### Requirement: Gradients in a file
The gradients of shapes SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 20 or higher from
then on. Shapes in older files SHALL keep their plain fills.

#### Scenario: Save and open a gradient
- **WHEN** the user saves a board with a linear and a radial gradient and opens the file again
- **THEN** both are as before
