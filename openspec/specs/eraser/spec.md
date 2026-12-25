# eraser Specification

## Purpose

Taking things off the board: whole objects at a time, as quickly as drawing them.

## Requirements

### Requirement: Erase what the pointer touches
While the left button is held, the eraser SHALL remove at once the topmost object that the pointer comes within 6 screen
pixels of. It reaches strokes, lines, arrows and shapes without a fill at their drawn line, a connector also at its texts; a
filled shape also everywhere inside it; a text in the box around it; a note, a Mermaid diagram or an image anywhere.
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
While the pointer rests on the board with the eraser, the object that a click there would remove SHALL
show faint, and no other. What the eraser passes over, such as a locked object or the
inside of a shape without a fill, SHALL look as always.

#### Scenario: Point at a line before erasing
- **WHEN** the eraser is active and the user moves the pointer onto a line and away again
- **THEN** the line is faint while the pointer is on it and as before afterwards, and it is still on the board

#### Scenario: Point at what the eraser passes over
- **WHEN** the eraser is active and the user rests the pointer on the outline of a locked rectangle, and then inside a rectangle without a fill
- **THEN** both rectangles look as before

#### Scenario: Point at a mark over a filled box
- **WHEN** the eraser is active and the user rests the pointer where a highlighter stroke lies over a filled rectangle, and then on the rectangle beside the stroke
- **THEN** first only the stroke is faint, and then only the rectangle

### Requirement: Erase a shape without an outline
Of a shape without an outline the eraser SHALL reach everything inside its form when it has a fill, and else the box around
its text.

#### Scenario: A shape that is only a text
- **WHEN** the user clicks with the eraser inside a rectangle without fill and outline, first beside its text and then on it
- **THEN** the rectangle stays at the first click and is removed at the second

### Requirement: Only the topmost object
At each place the eraser SHALL remove only the object that lies on top there in the drawing order. What it passes over, such
as a locked object or the inside of a shape without a fill, SHALL NOT count: it takes the next object below, but nothing that
a frame hides.

#### Scenario: A mark over a filled box
- **WHEN** a highlighter stroke lies over a filled rectangle and the user clicks with the eraser where both are
- **THEN** the stroke is removed and the rectangle stays, and a second click there removes the rectangle

#### Scenario: A mark behind a filled box
- **WHEN** the highlighter stroke has been sent to the back and the user clicks with the eraser where both are
- **THEN** the rectangle is removed and the stroke stays

### Requirement: A drag goes by the board at the press
A drag of the eraser SHALL go by the board as it was when the button was pressed: at each place it SHALL remove what was on top there
then, and nothing more when that is already erased.

#### Scenario: A small movement on a mark
- **WHEN** the user presses the eraser on a highlighter stroke over a filled rectangle and moves it along the stroke before letting go
- **THEN** the stroke is removed and the rectangle stays

#### Scenario: On beyond the mark
- **WHEN** the user drags the eraser from a highlighter stroke to a part of the filled rectangle that the stroke did not cover
- **THEN** the stroke and the rectangle are removed, and one undo brings both back

### Requirement: Others change the board during an eraser drag
Of what others in the room change during a drag of the eraser, the drag SHALL NOT remove what they added, nor what they
locked or moved away from under the pointer, and SHALL NOT take another object in its place. Undoing the drag SHALL bring back
what the drag removed, and not what others deleted.

#### Scenario: Others change the board during the drag
- **WHEN** Stefan holds the eraser down, Anna deletes one of two lines and draws a stroke, and Stefan then drags over all three places
- **THEN** only the other line is removed by the drag, and Stefan's undo brings that line back and not the one Anna deleted
