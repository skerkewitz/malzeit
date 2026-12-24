## ADDED Requirements

### Requirement: Typing in the inspector's fields
What the user types into a field of the inspector SHALL go to the objects it was typed for, also when the next press is on
the board, on another object, on a tool or on another control. A field for a number that is left empty SHALL change
nothing and show the old value again. The same fields in the Details and Grids popovers SHALL do the same.

#### Scenario: A width and a press on another object
- **WHEN** one of two rectangles is selected, the user types 12 into the width's field and clicks the other rectangle
- **THEN** the first rectangle is 12 wide, the other one is selected and as wide as before

#### Scenario: A frame's name and a press on the board
- **WHEN** a frame is selected, the user types "Plan" into Name and clicks the empty board
- **THEN** the frame is named "Plan" and nothing is selected

#### Scenario: A number and a press on a tool
- **WHEN** a frame with columns is selected, the user types 6 into Count and clicks the pen in the toolbar
- **THEN** the frame has 6 columns and the pen is active

### Requirement: Leave a field of the inspector
Enter in a field of one line in the inspector SHALL take what was typed and leave the field. Escape SHALL leave every field: a text SHALL
be kept as typed, and a number SHALL be dropped, so that the old value shows again. After both the selection SHALL stay,
and the next key SHALL go to the board, or to the mind map editor while it is open.

#### Scenario: Enter, then Delete
- **WHEN** a frame is selected and the user types "Plan" into Name, presses Enter and then Delete
- **THEN** the frame was named "Plan" and is deleted

#### Scenario: Escape keeps a text
- **WHEN** an image is selected and the user types into its description and presses Escape
- **THEN** the image has the description and is still selected, and the next Escape selects nothing

#### Scenario: Escape drops a number
- **WHEN** a rectangle 3 wide is selected and the user types 12 into the width's field and presses Escape
- **THEN** the field shows 3 again, the rectangle is 3 wide and still selected, and there is no change to undo for it
