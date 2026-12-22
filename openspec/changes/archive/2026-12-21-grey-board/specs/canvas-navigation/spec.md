# canvas-navigation Specification

## RENAMED Requirements

- FROM: `### Requirement: Endless white canvas`
- TO: `### Requirement: Endless grey canvas`

## MODIFIED Requirements

### Requirement: Endless grey canvas
The canvas SHALL fill the browser window beside the inspector, have a plain light grey background,
`#ececec`, unless the grid is on (see `layout`),
and have no edges: it can be moved in every direction without limit.

#### Scenario: Open the app
- **WHEN** the app's page has loaded
- **THEN** a light grey canvas fills the window beside the inspector, with no scroll bars

#### Scenario: Window resized
- **WHEN** the user resizes the browser window
- **THEN** the canvas fills the new size beside the inspector, and what was drawn keeps its position relative to the top left corner of the canvas

#### Scenario: A frame on the grey board
- **WHEN** the user draws a frame and a rectangle with the light grey fill beside it
- **THEN** the frame's inside is white, the board around it grey, and the rectangle's fill differs from the board
