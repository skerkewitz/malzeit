# move-and-resize Specification

## Purpose

Rearranging what is on the board: moving objects to another place and making them larger or
smaller, without drawing them again.

## Requirements

### Requirement: Move by dragging
With the Select or Lasso tool, dragging a selected object SHALL move every selected object by
the same distance, following the pointer. Dragging an object that is not selected SHALL first
make it the only selected object and then move it. A press and release that moves the pointer
less than 3 screen pixels SHALL NOT move anything.

#### Scenario: Move a note
- **WHEN** the user drags a note 100 pixels to the right with the Select tool
- **THEN** the note is 100 canvas units further right at 100% zoom, and still selected

#### Scenario: Move two objects
- **WHEN** a stroke and a rectangle are selected and the user drags the stroke
- **THEN** the stroke and the rectangle move together

### Requirement: Resize with the corner handles
Dragging a corner handle of the selection SHALL scale the selected objects from the opposite
corner, following the pointer. Shift SHALL keep the selection's proportions. A selection that
contains a text, a Mermaid diagram or an image SHALL always keep its proportions; a text's size
SHALL scale with it, and a diagram's drawing and an image's picture SHALL scale with their box.
Line widths SHALL stay as they are. The selection SHALL NOT turn over: it stops at a small
minimum size.

#### Scenario: Larger rectangle
- **WHEN** a 100 by 100 rectangle is selected and the user drags its bottom right handle 50 pixels right and 100 pixels down
- **THEN** the rectangle is 150 wide and 200 high, with its top left corner where it was

#### Scenario: Note text refits
- **WHEN** a note is made twice as large
- **THEN** its text is laid out again for the new size and still fits inside it

#### Scenario: Text keeps its proportions
- **WHEN** a text of size 24 is selected and the user drags a corner so that the selection becomes twice as wide
- **THEN** the text is size 48, and the selection is twice as wide and twice as high

#### Scenario: Diagram keeps its proportions
- **WHEN** a Mermaid diagram 300 wide and 100 high is selected and the user drags its bottom right handle until the selection is 600 wide
- **THEN** the diagram is 600 wide and 200 high, and its drawing is twice as large

#### Scenario: Image keeps its proportions
- **WHEN** an image 400 wide and 300 high is selected and the user drags its bottom right handle until the selection is 200 wide
- **THEN** the image is 200 wide and 150 high, and shows the whole picture

### Requirement: Move the end of a line or arrow
When a single line or arrow is selected, dragging the handle on one of its ends SHALL move that
end and leave the other one where it is. Shift SHALL turn the line in steps of 45°.

#### Scenario: Longer arrow
- **WHEN** an arrow is selected and the user drags its end handle 100 pixels further
- **THEN** the arrow's start stays and its end is at the new place, with the head there

### Requirement: Bend a connector
When a single connector is selected, dragging its bend handle SHALL bend it: a curve so that it
runs through the pointer, an elbow by moving its middle segment across with the pointer, and a
straight connector by turning it into a curve through the pointer. The handle SHALL sit at the
middle of the arc, of the middle segment, or halfway between the ends; an elbow with only one
turn has none. Resizing a selection SHALL scale a bend with it.

#### Scenario: Bend a straight arrow
- **WHEN** a straight arrow is selected and the user drags its bend handle 80 pixels to one side
- **THEN** the arrow becomes a curve whose middle is 80 pixels off the straight line

#### Scenario: Move the middle of an elbow
- **WHEN** an elbow connector runs from left to right with a vertical middle segment, and the user drags its bend handle 50 pixels to the right
- **THEN** the middle segment is 50 pixels further right and both ends stay where they were
