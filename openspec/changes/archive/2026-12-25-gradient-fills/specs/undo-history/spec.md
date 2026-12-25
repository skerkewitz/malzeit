## ADDED Requirements

### Requirement: One change for a gradient
Dragging a handle of a gradient, from pressing to releasing, SHALL be one change. So SHALL be picking a kind of fill, a second colour, the swap of the two, and typing a
number.

#### Scenario: Undo a drag of a gradient
- **WHEN** the user drags the end of a gradient in several moves and presses Ctrl+Z
- **THEN** the gradient is as before the drag
