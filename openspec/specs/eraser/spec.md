# eraser Specification

## Purpose

Taking things off the board: whole objects at a time, as quickly as drawing them.

## Requirements

### Requirement: Erase what the pointer touches
With the eraser, every object that the pointer comes within 6 screen pixels of while the left
button is held SHALL be removed from the board at once. For strokes, lines, arrows and shapes
this means their drawn line; for text, the box around the text; for a note, a Mermaid diagram
or an image, the whole of it.

#### Scenario: Wipe over two strokes
- **WHEN** the eraser is active and the user drags across two strokes
- **THEN** both strokes disappear as the pointer reaches them

#### Scenario: Click on a line
- **WHEN** the eraser is active and the user clicks on a line
- **THEN** the line is removed

#### Scenario: Click in the middle of a note
- **WHEN** the eraser is active and the user clicks in the middle of a note
- **THEN** the note is removed

#### Scenario: Click inside a diagram
- **WHEN** the eraser is active and the user clicks inside a Mermaid diagram
- **THEN** the diagram is removed

#### Scenario: Click inside an image
- **WHEN** the eraser is active and the user clicks in the middle of an image
- **THEN** the image is removed

### Requirement: Only the outline counts
Inside a rectangle or ellipse, away from its outline, the eraser SHALL NOT remove the shape.

#### Scenario: Drag inside a rectangle
- **WHEN** the user drags the eraser inside a large rectangle without touching its outline
- **THEN** the rectangle stays

### Requirement: The eraser's pointer
While the eraser is active, the pointer over the canvas SHALL show as a small circle.

#### Scenario: Pick the eraser
- **WHEN** the user presses `E` with the pointer over the canvas
- **THEN** the pointer shows as a circle
