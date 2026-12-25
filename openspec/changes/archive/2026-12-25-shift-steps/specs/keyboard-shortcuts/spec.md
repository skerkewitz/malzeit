## ADDED Requirements

### Requirement: Shift and Ctrl change a step
Where the arrow keys, the wheel or a drag on a control change a value in steps, Shift SHALL take a larger step and never a finer one.
Where a control has fixed stops, Ctrl (Command on macOS) SHALL leave them for fine steps, as it places freely on the board (see
`layout`), also with Shift held; no other control SHALL have a finer step with Ctrl. How large the steps are is said with each control.

#### Scenario: Shift is the larger step everywhere
- **WHEN** the user presses the up arrow key with and without Shift on the width's track, in the exact width's field, on the brightness of the colour picker and with a rectangle selected on the board
- **THEN** each goes further with Shift than without

## MODIFIED Requirements

### Requirement: The held keys in the overview
The overview SHALL say what Shift, Ctrl, Alt and Space do while they are held, also what Shift and Ctrl do to a step, and that the hint bar shows
the keys of the present action while it goes on (see `key-hints`).

#### Scenario: Look up Alt
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that Alt with a drag on an empty spot selects with a lasso, and that Space with a drag moves the view

#### Scenario: Look up Shift and Ctrl
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that Shift takes larger steps in a control and with the arrow keys, and that Ctrl sets a width in steps of 0.1
