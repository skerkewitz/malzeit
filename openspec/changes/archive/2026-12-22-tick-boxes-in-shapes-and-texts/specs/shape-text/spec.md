# shape-text delta

## ADDED Requirements

### Requirement: Ticking a box in a shape
A box in a shape with Markdown on SHALL be ticked and unticked as one in a note, and the pointer SHALL
show the same on it (see "Ticking a box" and "What the pointer shows on a box" in `sticky-notes`),
with the text centred or aligned left, and also inside a shape without fill. A box in a locked shape
SHALL NOT be ticked; one in a grouped shape SHALL.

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
- **THEN** the pointer is a hand, and a tooltip shows "Tick" and Ctrl+click
