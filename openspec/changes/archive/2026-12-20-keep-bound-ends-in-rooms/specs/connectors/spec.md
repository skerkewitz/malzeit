## ADDED Requirements

### Requirement: Stuck ends stay stuck in a room
In a room, every end stuck to an object SHALL be shown at its place on that object on every
board, whatever order the changes of the people in the room reach the server in, and after any
undo or redo. An end stuck to an object that a colleague removed SHALL stay where it is, and
SHALL stick to the object again when the removal is undone.

#### Scenario: Move and stick at the same time
- **WHEN** Anna moves a rectangle 300 pixels to the right while Ben sticks the end of an arrow to its left side, and Ben's change reaches the server after Anna's
- **THEN** both see the arrow end at the middle of the rectangle's left side in its new place

#### Scenario: A move undone after a colleague stuck an arrow to it
- **WHEN** Anna moves a rectangle, Ben sticks an arrow to it in its new place, and Anna undoes her move
- **THEN** both see the rectangle back in its old place and the arrow end still at its place on the rectangle
