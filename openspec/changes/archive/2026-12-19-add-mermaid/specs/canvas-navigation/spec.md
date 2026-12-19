# Spec Delta

## MODIFIED Requirements

### Requirement: Endless white canvas
The canvas SHALL fill the browser window beside the inspector, have a plain white background,
and have no edges: it can be moved in every direction without limit.

#### Scenario: Open the app
- **WHEN** the app's page has loaded
- **THEN** a white canvas fills the window beside the inspector, with no scroll bars

#### Scenario: Window resized
- **WHEN** the user resizes the browser window
- **THEN** the canvas fills the new size beside the inspector, and what was drawn keeps its position relative to the top left corner of the canvas

### Requirement: Show and reset the zoom
The page SHALL show the current zoom as a percentage. Clicking it SHALL set the zoom back to
100% around the centre of the canvas.

#### Scenario: Reset the zoom
- **WHEN** the zoom is 250% and the user clicks the zoom display
- **THEN** the zoom becomes 100% and the display shows 100%
