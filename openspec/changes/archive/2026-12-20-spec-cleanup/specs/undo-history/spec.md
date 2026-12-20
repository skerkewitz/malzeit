## MODIFIED Requirements

### Requirement: Undo and redo
Ctrl+Z SHALL undo the last change. Ctrl+Y and Ctrl+Shift+Z SHALL redo the last change that was
undone. On macOS the Command key SHALL work in place of Ctrl. The undo and redo buttons (see
"The controls at the bottom left" in `page-layout`) SHALL undo and redo as these keys do, and
SHALL be disabled when there is nothing to undo or redo.

#### Scenario: Undo a rectangle
- **WHEN** the user draws a rectangle and presses Ctrl+Z
- **THEN** the rectangle is gone, and Ctrl+Y brings it back

#### Scenario: Nothing to undo
- **WHEN** the page has just loaded
- **THEN** the undo and redo buttons are disabled

#### Scenario: Undo with the button
- **WHEN** the user draws a rectangle and clicks the undo button
- **THEN** the rectangle is gone and the redo button is enabled
