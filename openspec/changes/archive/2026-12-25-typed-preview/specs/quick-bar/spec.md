## ADDED Requirements

### Requirement: Escape with a half-typed number in the quick bar
Escape in the Width or Text size control of the quick bar SHALL close the control and drop a number that is typed there and not taken
yet, so that the board shows the old value again. A press outside SHALL close it and take the number.

#### Scenario: Escape in the text size control
- **WHEN** a text of size 24 is selected, and the user types 48 into the quick bar's text size control and presses Escape
- **THEN** the board showed the text at 48, it is at 24 again, the control is closed, the text is selected and there is no change to undo for it
