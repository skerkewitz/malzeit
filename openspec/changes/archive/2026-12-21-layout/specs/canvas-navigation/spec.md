# canvas-navigation Delta

## MODIFIED Requirements

### Requirement: Endless white canvas
The canvas SHALL fill the browser window beside the inspector, have a plain white background
unless the grid is on (see `layout`),
and have no edges: it can be moved in every direction without limit.

#### Scenario: Open the app
- **WHEN** the app's page has loaded
- **THEN** a white canvas fills the window beside the inspector, with no scroll bars

#### Scenario: Window resized
- **WHEN** the user resizes the browser window
- **THEN** the canvas fills the new size beside the inspector, and what was drawn keeps its position relative to the top left corner of the canvas
