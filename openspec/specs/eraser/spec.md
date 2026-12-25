# eraser Specification

## Purpose

Taking things off the board: whole objects at a time, as quickly as drawing them.

## Requirements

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

### Requirement: Only the outline counts
Inside a shape with an outline and without a fill, away from its outline, the eraser SHALL NOT remove the shape, even
where the shape's text is drawn.

#### Scenario: Drag inside a rectangle
- **WHEN** the user drags the eraser inside a large rectangle without touching its outline
- **THEN** the rectangle stays

#### Scenario: Over a shape's text
- **WHEN** the user drags the eraser across the text "API" in a rectangle without a fill
- **THEN** the rectangle and its text stay

### Requirement: The eraser's pointer
While the eraser is active, the pointer over the canvas SHALL show as a small circle.

#### Scenario: Pick the eraser
- **WHEN** the user presses `E` with the pointer over the canvas
- **THEN** the pointer shows as a circle

### Requirement: The eraser, groups and locked objects
The eraser SHALL pass over locked objects. Of a group it SHALL remove only the objects it touches.

#### Scenario: Erase over a locked shape
- **WHEN** a stroke lies on a locked rectangle and the user drags the eraser over both
- **THEN** the stroke is gone and the rectangle is still there

#### Scenario: Erase one of a group
- **WHEN** two notes are a group and the user clicks one with the eraser
- **THEN** only that note is gone

### Requirement: Show what a click would erase
While the pointer rests on the board with the eraser, the objects that a click there would remove SHALL
show faint, all of them where several lie there. What the eraser passes over, such as a locked object or the
inside of a shape without a fill, SHALL look as always.

#### Scenario: Point at a line before erasing
- **WHEN** the eraser is active and the user moves the pointer onto a line and away again
- **THEN** the line is faint while the pointer is on it and as before afterwards, and it is still on the board

#### Scenario: Point at what the eraser passes over
- **WHEN** the eraser is active and the user rests the pointer on the outline of a locked rectangle, and then inside a rectangle without a fill
- **THEN** both rectangles look as before

### Requirement: Erase a shape without an outline
Of a shape without an outline the eraser SHALL reach everything inside its form when it has a fill, and else the box around
its text.

#### Scenario: A shape that is only a text
- **WHEN** the user clicks with the eraser inside a rectangle without fill and outline, first beside its text and then on it
- **THEN** the rectangle stays at the first click and is removed at the second
