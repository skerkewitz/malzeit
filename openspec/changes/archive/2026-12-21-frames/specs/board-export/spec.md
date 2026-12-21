# board-export Specification

## MODIFIED Requirements

### Requirement: What is exported
When objects are selected, an export SHALL hold only the selected objects, and
with a frame everything in it; otherwise it SHALL
hold the whole board. Objects SHALL appear in their drawing order. Selection outlines,
handles, the pointer and the lasso SHALL NOT appear in the image.

#### Scenario: Selection only
- **WHEN** the board has a red rectangle and a blue ellipse, the user selects the ellipse and downloads a PNG
- **THEN** the image shows the ellipse and no part of the rectangle, and no selection outline

#### Scenario: Nothing selected
- **WHEN** the board has a red rectangle and a blue ellipse, nothing is selected, and the user downloads a PNG
- **THEN** the image shows both

#### Scenario: Export one frame
- **WHEN** the board has a frame with a note and a rectangle outside, and the user selects the frame and downloads an SVG
- **THEN** the image holds the frame with its name and the note, and not the rectangle
