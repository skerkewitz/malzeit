## ADDED Requirements

### Requirement: The board shows a number while it is typed
While the user types into a field for a number, the board SHALL show the objects as leaving the field then would make them, for
each value on the way as well. With no number in the field, as when it is empty or holds only a minus, the board SHALL show
them as they are. It SHALL hold for every field for a number in the inspector, and for the same fields in the quick bar and
the Grids popover.

#### Scenario: A number shows while it is typed
- **WHEN** an arc from 0° to 90° is selected, and the user types 120 into the field for its end and then presses Enter
- **THEN** the arc ends at 1°, at 12° and at 120° after the three digits, and one Ctrl+Z after Enter takes it back to 90°

#### Scenario: No number in the field
- **WHEN** a rectangle 200 wide is selected, and the user types 300 into W, empties the field and types a minus
- **THEN** the board shows it 300 wide, and then 200 wide both times

#### Scenario: A number outside the limits
- **WHEN** a rectangle is selected and the user types 80 into the width of its outline, which goes to 50
- **THEN** the board shows the outline 50 wide, and it is 50 wide after Enter

#### Scenario: Type a grid's number in the popover
- **WHEN** the Grids popover of a frame with columns is open and the user types 6 into Count, and then presses Escape
- **THEN** the board shows 6 columns, and then as many as before, with the popover open and nothing to undo for it

### Requirement: A typed number is one change
What the board shows while a number is typed SHALL be no change: it SHALL NOT be saved or undone. Leaving the field or Enter SHALL
make the number typed last one change.

#### Scenario: Three digits, one change
- **WHEN** a rectangle is selected, and the user types 120 into Y and clicks the empty board
- **THEN** its Y is 120, and one Ctrl+Z takes it back to where it was

### Requirement: Others while a number is typed
In a room only the person who types SHALL see the number on the board until it is a change. When somebody else changes the
objects meanwhile, the board SHALL show that change together with the number, and what somebody else deleted SHALL stay deleted.
Undo SHALL then take back only the typed number.

#### Scenario: Only the one who types sees it
- **WHEN** Anna types 700 into X of a rectangle at 300 that Stefan sees as well, and then presses Enter
- **THEN** the rectangle is at 300 on Stefan's page until Enter, and then at 700

#### Scenario: Somebody else changes it meanwhile
- **WHEN** Anna types 700 into X of a rectangle, Stefan moves it down and paints it blue, and Anna presses Enter and Ctrl+Z
- **THEN** her board shows it blue, lower and at 700 before Enter, and after Ctrl+Z blue, lower and at the X it had

#### Scenario: Somebody else deletes it meanwhile
- **WHEN** Anna types into a field for a rectangle and Stefan deletes the rectangle
- **THEN** it is gone from both boards and stays gone, Anna has no change to undo for it, and new objects look as before

### Requirement: The page stays while a number is typed
While a number is typed, the inspector, the quick bar, the popover and the field SHALL stay where they are, whatever the number does
to the objects, and the field SHALL keep what was typed and its cursor.

#### Scenario: Nothing moves while a number is typed
- **WHEN** a text is selected and the user types 120 as its size, into the inspector or into the quick bar's control
- **THEN** the field and the quick bar are where they were after each digit, and the field holds what was typed

## MODIFIED Requirements

### Requirement: Leave a field of the inspector
Enter in a field of one line in the inspector SHALL take what was typed and leave the field. Escape SHALL leave every field: a text SHALL
be kept as typed, and a number SHALL be dropped, so that the field and the board show the old value again. After both the selection SHALL stay,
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
