# Spec Delta

## ADDED Requirements

### Requirement: Frame details
When exactly one frame is selected, the inspector SHALL show, instead of the hint, its name to
edit and its grids, the same list with the same controls as the Grids popover (see `quick-bar`).
A change in either SHALL show in the other at once.

#### Scenario: A frame selected
- **WHEN** the user selects a frame with a grid of columns
- **THEN** the inspector shows the frame's name and one grid, of columns, with its values

#### Scenario: Change in the inspector
- **WHEN** one frame is selected, its Grids popover is open, and the user sets the count of its columns to 6 in the inspector
- **THEN** the frame shows 6 columns, and the popover shows the count 6
