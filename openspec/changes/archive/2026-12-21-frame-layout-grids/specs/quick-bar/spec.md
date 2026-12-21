# Spec Delta

## ADDED Requirements

### Requirement: Grids in the quick bar
When the selection is one frame, the quick bar SHALL hold Grids, Delete and More.

#### Scenario: A frame
- **WHEN** one frame is selected
- **THEN** the quick bar shows Grids, Delete and More

### Requirement: Grids popover
Grids SHALL open a popover with the frame's list of grids (see `frames`): for each grid its kind,
a button to hide or show it, its colour and opacity, a button to remove it, and the values of its
kind; below the list, Add grid. The popover SHALL open beside the selection as Details does, and
can be moved and pinned as every popover can.

#### Scenario: Open the grids
- **WHEN** a frame in the middle of the board with one grid of squares is selected and the user clicks Grids
- **THEN** a popover opens to the right of the frame with one grid, of squares, its size, colour and opacity, and Add grid

#### Scenario: The values of columns
- **WHEN** the Grids popover of a frame is open and the user adds a grid
- **THEN** the new grid shows Columns, its count 12, Stretch, its gutter 20 and its margin 20, and no width or offset

#### Scenario: Columns on the left
- **WHEN** the user sets a grid of columns in the Grids popover to Left
- **THEN** the grid shows its count, gutter, width and offset, and no margin
