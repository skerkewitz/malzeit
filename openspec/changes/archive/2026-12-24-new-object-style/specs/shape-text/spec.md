## MODIFIED Requirements

### Requirement: Text size
A shape's text SHALL have a size from 4 to 400 board units, chosen as `drawing-style` says; new shapes
SHALL get 24, or the size picked last for a shape. How the size is used depends on how the text fits.

#### Scenario: Large text
- **WHEN** the user sets the text size of a large rectangle holding "API" to 36
- **THEN** "API" is 36 units high
