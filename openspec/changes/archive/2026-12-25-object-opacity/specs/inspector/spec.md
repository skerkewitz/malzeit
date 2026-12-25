## ADDED Requirements

### Requirement: Opacity in the inspector
Below the position and size of a selection that is not locked and not only frames, the inspector SHALL show an Opacity row
with a slider and a field in percent. With whole groups selected it SHALL show and set the groups' opacity, inside a
group that of the selected objects. Each group and each object outside one SHALL get the value for itself. Where they
differ, the row SHALL say Mixed.

#### Scenario: Fade a group in the inspector
- **WHEN** a group is selected and the user types 40 in the Opacity field
- **THEN** the group has 40%, its objects still have 100% each, and Ctrl+Z brings the group back to 100%

#### Scenario: Fade an object inside a group
- **WHEN** the user picks one object inside a group of 40% and types 50
- **THEN** the object has 50%, and the group still has 40%

#### Scenario: Several opacities
- **WHEN** an object of 100% and one of 40% are selected and the user types 70
- **THEN** the field said Mixed before, and both have 70%

#### Scenario: No opacity for a frame
- **WHEN** a frame alone is selected
- **THEN** the inspector has no Opacity row

### Requirement: Dragging the opacity
While the slider is dragged the board SHALL show the opacity, and letting go SHALL make it one change. Escape SHALL give the
drag up.

#### Scenario: Drag the opacity
- **WHEN** the user drags the slider to the left, presses Escape, and then drags it again and lets go
- **THEN** the board shows each opacity on the way, the first drag changes nothing, and the second is one change
