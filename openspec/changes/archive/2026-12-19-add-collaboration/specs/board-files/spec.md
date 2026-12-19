# Spec Delta

## ADDED Requirements

### Requirement: Open a file in a room
In a room, opening a file SHALL always ask first whether to replace the board for everyone in
the room, also when the board has no unsaved changes; on agreement, the file's objects SHALL
replace the room's board on every board in the room. Saving in a room SHALL work as outside a
room and SHALL change nothing for the others.

#### Scenario: Replace for everyone
- **WHEN** Anna and Stefan are in a room with a stroke, and Anna opens a file with two notes and agrees
- **THEN** both boards have the two notes and no stroke

#### Scenario: Cancel in a room
- **WHEN** Anna opens a file in a room and cancels the question
- **THEN** the room's board is unchanged on both boards
