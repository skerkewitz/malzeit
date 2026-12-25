## ADDED Requirements

### Requirement: Set a gradient by its handles
A single selected shape with a gradient SHALL show the gradient's line with a handle at each end, in the colour that is there. Dragging an end of a
linear gradient SHALL set its direction and length, dragging the outer end of a radial one its reach, and dragging the centre SHALL move the whole
gradient. On a shape at an angle all of this SHALL go by the shape's own sides.

#### Scenario: Drag the end of the line
- **WHEN** the user drags the lower end of a gradient from top to bottom to the right edge
- **THEN** the gradient runs from the top to that place

#### Scenario: Move the centre
- **WHEN** the user drags the centre of a radial gradient
- **THEN** the gradient reaches as far as before around the new centre

#### Scenario: Drag on a turned shape
- **WHEN** a shape at 90° with a gradient is selected and the user drags an end
- **THEN** that end of the gradient is where the pointer is

#### Scenario: Give the drag of a gradient up
- **WHEN** the user presses Escape during such a drag
- **THEN** the gradient is as before, and the shape stays selected

### Requirement: Where the end of a gradient goes
The dragged end of a gradient SHALL snap to the edges and the middles of the shape, with Ctrl to nothing. With Shift the line SHALL keep to
steps of 15°.

#### Scenario: Steps of 15 degrees for a gradient
- **WHEN** the user drags an end with Shift held
- **THEN** the line keeps to steps of 15°, and the hint bar names Shift

#### Scenario: Without snapping
- **WHEN** the user drags an end close to an edge with Ctrl held
- **THEN** it stays at the pointer

### Requirement: Where a gradient's handles sit
Where another handle or a connect dot is, the gradient's handle SHALL show beside it on the line, and a press on the other handle SHALL be for that
one. A locked shape, and one smaller than 24 screen pixels in one direction or than 48 in the other, SHALL NOT show the handles.

#### Scenario: Room for the other handles
- **WHEN** a triangle with a gradient from top to bottom is selected and the user drags its upper corner
- **THEN** the corner moves and the gradient stays, and a drag of the handle a little below sets the gradient
