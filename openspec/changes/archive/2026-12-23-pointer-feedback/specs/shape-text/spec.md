## MODIFIED Requirements

### Requirement: Ticking a box in a shape
A box in a shape SHALL be ticked and unticked, and the pointer SHALL show the same on it, as "Ticking a
box" and "What the pointer shows on a box" in `formatted-text` say, with the text centred or aligned
left, and also inside a shape without fill.

#### Scenario: Tick a box in a shape
- **WHEN** a rectangle without fill shows empty boxes before "slides" and "room", Select is active and the user Ctrl+clicks the box before "slides"
- **THEN** that box is ticked, the rectangle's text holds "- [x] slides", the selection does not change, and the same click again empties the box

#### Scenario: Tick a box in text aligned left
- **WHEN** the text of a rectangle with an empty box is aligned left and the user Ctrl+clicks the box
- **THEN** the box is ticked

#### Scenario: A box in a locked shape
- **WHEN** a rectangle with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

#### Scenario: A box in a grouped shape
- **WHEN** a rectangle with an empty box is in a group and the user Ctrl+clicks the box
- **THEN** the box is ticked, and the group is not selected

#### Scenario: The tooltip of a box in a shape
- **WHEN** a rectangle without fill shows an empty box and the user rests the pointer on it with Select active
- **THEN** a tooltip shows "Tick" and Ctrl+click, and the pointer is a hand once the user holds Ctrl
