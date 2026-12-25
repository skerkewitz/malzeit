# Spec Delta

## MODIFIED Requirements

### Requirement: Unstick
An end SHALL stop sticking when it is dragged by its handle off any object, when its connector
is moved or resized with other objects but without the one it sticks to, and when that object is removed.
An end dragged onto another object SHALL stick to it. A connector moved or resized with the objects it
sticks to SHALL stay stuck, and so SHALL one dragged on its own (see "Reshape a stuck connector
by dragging it" in `move-and-resize`).

#### Scenario: Move the arrow alone
- **WHEN** an arrow is stuck to two rectangles and the user selects only the arrow and drags its middle 60 pixels up
- **THEN** both ends still stick to their rectangles, and the arrow runs through a new control point 60 pixels above where it was grabbed

#### Scenario: Drag a free arrow
- **WHEN** an arrow with no stuck end is selected and the user drags it 100 pixels to the right
- **THEN** the whole arrow is 100 pixels further right

#### Scenario: Move the arrow with another object
- **WHEN** an arrow is stuck to two rectangles, and the user selects the arrow and a note and moves them
- **THEN** the arrow moves with the note and neither of its ends sticks any more

#### Scenario: Delete a connected rectangle
- **WHEN** an arrow is stuck to a rectangle and the user deletes the rectangle
- **THEN** the arrow stays where it was, and its end no longer sticks

#### Scenario: Move everything
- **WHEN** an arrow and both rectangles it sticks to are selected and moved
- **THEN** the arrow still sticks to both

#### Scenario: Resize the arrow with another object
- **WHEN** an arrow is stuck to two rectangles, and the user selects the arrow and a note and resizes them
- **THEN** the arrow is resized with the note and neither of its ends sticks any more
