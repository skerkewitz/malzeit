## MODIFIED Requirements

### Requirement: Move with the arrow keys
With the Select or Lasso tool, an arrow key SHALL move the selection by 1 canvas unit in its direction, and with Shift by 10 (see "Shift and Ctrl
change a step" in `keyboard-shortcuts`), at every zoom and without snapping. A key held down SHALL go on moving. While an image is cropped, an arrow key SHALL end that first.

#### Scenario: One unit and ten
- **WHEN** the grid is on, the zoom is not 100%, a rectangle is selected, and the user presses the right arrow key and then Shift and the down arrow key
- **THEN** the rectangle is 1 canvas unit further right and 10 further down

