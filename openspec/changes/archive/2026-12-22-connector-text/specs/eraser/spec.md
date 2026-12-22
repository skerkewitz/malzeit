## MODIFIED Requirements

### Requirement: Erase what the pointer touches
With the eraser, every object that the pointer comes within 6 screen pixels of while the left
button is held SHALL be removed from the board at once. For strokes, lines, arrows and shapes
without a fill this means their drawn line, for a connector also its texts; for a filled shape, the outline and everything inside
it; for text, the box around the text; for a note, a Mermaid diagram or an image, the whole of it.
Frames SHALL not be erased, only what is in them.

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

#### Scenario: Click inside a filled shape
- **WHEN** the eraser is active and the user clicks in the middle of a diamond with a light blue fill
- **THEN** the diamond is removed

#### Scenario: Wipe over a frame's edge
- **WHEN** the eraser is active and the user drags from outside a frame over its edge and a stroke in it
- **THEN** the stroke is removed and the frame is still there

#### Scenario: Click on a connector's text
- **WHEN** the eraser is active and the user clicks on the text an arrow carries at its end
- **THEN** the arrow is removed with its texts
