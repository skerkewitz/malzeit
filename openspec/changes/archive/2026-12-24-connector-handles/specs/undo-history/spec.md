## MODIFIED Requirements

### Requirement: Ticks in the history
Ticking or unticking a box SHALL be one change. Undoing or redoing it SHALL change only that box
in the text the object has then, of a connector in the one of its texts the box is in, and SHALL do nothing when the box's line is no longer there.

#### Scenario: Undo a tick
- **WHEN** the user ticks a box and presses Ctrl+Z
- **THEN** the box is empty again, and Ctrl+Y ticks it

#### Scenario: Undo a tick in a shape or a text
- **WHEN** the user ticks a box in a rectangle and one in a text and presses Ctrl+Z twice
- **THEN** first the box in the text and then the one in the rectangle is empty again, and Ctrl+Y twice ticks both

#### Scenario: Undo a tick after a colleague's tick
- **WHEN** Anna ticks "slides", Stefan then ticks "room" in the same note, and Anna undoes
- **THEN** "slides" is empty and "room" stays ticked on both boards

#### Scenario: Undo a tick on an arrow
- **WHEN** the user ticks a box in the text at the start of an arrow and one in the text on its line, and presses Ctrl+Z
- **THEN** the box on the line is empty again, and the one at the start stays ticked
