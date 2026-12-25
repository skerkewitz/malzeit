# layout Specification Delta

## ADDED Requirements

### Requirement: Snap to equal gaps
While snapping to objects is on, what is moved SHALL also snap, within 6 screen pixels, to where its gap to a neighbour equals
the gap beside that: after the last of a row, before the first, or in the middle between two; and so down a column. An edge
or middle as close SHALL win, otherwise the nearest, in each direction for itself; the grid gives way. Each equal gap SHALL
show as a short line with its length. Drawing, resizing and the arrow keys SHALL not snap to gaps.

#### Scenario: After the last in a row
- **WHEN** two rectangles stand 30 apart in a row and the user drags a third to 34 from the last
- **THEN** it is 30 from the last, and two lines with "30" show in the two gaps until the button is released

#### Scenario: Before the first in a row
- **WHEN** two rectangles stand 30 apart in a row and the user drags a third to 27 before the first
- **THEN** it is 30 before the first

#### Scenario: In the middle between two
- **WHEN** the user drags a rectangle between two others to 4 pixels beside the middle between them
- **THEN** its gaps to both are equal

#### Scenario: Down a column
- **WHEN** two rectangles stand 30 apart in a column and the user drags a third to 33 below the last
- **THEN** it is 30 below the last, and a line shows in each of the two gaps

#### Scenario: An edge as close as an equal gap
- **WHEN** the user drags a rectangle to where the left edge of another is 3 pixels one way and an equal gap 3 pixels the other
- **THEN** the left edges are the same

#### Scenario: An equal gap nearer than an edge
- **WHEN** the user drags a rectangle to where the left edge of another is 5 pixels one way and an equal gap 2 pixels the other
- **THEN** the gaps are equal

#### Scenario: A copy continues the row
- **WHEN** two rectangles stand 30 apart in a row, the user presses Ctrl+D on the last and drags the copy to 33 behind it
- **THEN** the copy is 30 behind the last

#### Scenario: Gaps with snapping off
- **WHEN** the user drags a rectangle to 34 from the last of two that stand 30 apart, once with Ctrl held and once with snapping to objects switched off
- **THEN** both times it is where the pointer took it, and no line shows

### Requirement: Neighbours for equal gaps
Neighbours SHALL be the at most two nearest objects or groups in view on each side that overlap what is moved in the other
direction, in a frame those of the same frame. A gap with something in it SHALL not count, nor SHALL connectors and strokes.
A selection or group SHALL move as one box, and a turned object SHALL count as the upright box around it.

#### Scenario: Something in the gap
- **WHEN** two rectangles stand in a row with an ellipse between them, and the user drags a third to 4 pixels from where its gap would equal theirs
- **THEN** it goes exactly as far as the pointer

#### Scenario: The same frame
- **WHEN** two rectangles in a frame and one beside the frame are in a row, and the user drags a fourth in the frame to nearly the gap of the two
- **THEN** its gap equals theirs, and one that is dragged outside the frame does not snap to that gap

#### Scenario: Several at once into a row
- **WHEN** two rectangles stand 30 apart in a row and the user drags two others, selected together, to 34 from the last
- **THEN** the left one of them is 30 from the last, and the two lie to each other as before
