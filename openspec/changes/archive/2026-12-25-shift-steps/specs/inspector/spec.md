## ADDED Requirements

### Requirement: Larger steps in a field for a number
In a field of the inspector for a number that the up and down arrow keys change by a step, Shift with one of them SHALL go ten steps (see
"Shift and Ctrl change a step" in `keyboard-shortcuts`), within the field's limits. Each press SHALL be one change. The same fields in the
popovers of the quick bar SHALL do the same.

#### Scenario: Larger steps in a field
- **WHEN** a rectangle 3 wide is selected and the user presses Shift and the up arrow key in X, in Corner radius and in the exact width, and then Shift and the down arrow key five times in the last
- **THEN** X and the radius are 10 larger and the width is 4, then 0.5
