# undo-history Delta

## ADDED Requirements

### Requirement: One change for arranging
Each group, ungroup, step or jump in the drawing order, lock and unlock SHALL be one change in the
history. Undoing changes made before a lock SHALL work also on objects that are locked now.

#### Scenario: Undo a group
- **WHEN** the user groups two notes and presses Ctrl+Z
- **THEN** a click on one note selects it alone

#### Scenario: Undo bring to front
- **WHEN** the user brings the first of three overlapping shapes to the front and presses Ctrl+Z
- **THEN** it is below the other two again

#### Scenario: Undo a lock
- **WHEN** the user locks a note and presses Ctrl+Z
- **THEN** the note can be moved
