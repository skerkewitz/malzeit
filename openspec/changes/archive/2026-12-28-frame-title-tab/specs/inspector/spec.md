# inspector Delta

## MODIFIED Requirements

### Requirement: Frame details
When exactly one frame is selected, the inspector SHALL show, instead of the hint, its name to
edit, beside it for an outer frame a button that hides its title or shows it again, and its grids, the same list with the same controls as the Grids popover (see `quick-bar`).
A change in either SHALL show in the other at once.

#### Scenario: A frame selected
- **WHEN** the user selects a frame with a grid of columns
- **THEN** the inspector shows the frame's name and one grid, of columns, with its values

#### Scenario: Change in the inspector
- **WHEN** one frame is selected, its Grids popover is open, and the user sets the count of its columns to 6 in the inspector
- **THEN** the frame shows 6 columns, and the popover shows the count 6

#### Scenario: The button for the title
- **WHEN** the user selects an outer frame, and then a frame in it
- **THEN** the inspector has Hide title beside the name of the first, and no such button for the second
