# Delta: keyboard-shortcuts

## MODIFIED Requirements

### Requirement: The held keys in the overview
The overview SHALL say what Shift, Ctrl, Alt and Space do while they are held, also what Shift and Ctrl do to a step, and that the hint bar shows
the keys of the present action while it goes on (see `key-hints`).

#### Scenario: Look up Alt
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that Alt with a drag on an empty spot selects with a lasso and that Alt with a click makes a corner of a polygon smooth or sharp, and that Space with a drag moves the view

#### Scenario: Look up Shift and Ctrl
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that Shift takes larger steps in a control and with the arrow keys, and that Ctrl sets a width in steps of 0.1
