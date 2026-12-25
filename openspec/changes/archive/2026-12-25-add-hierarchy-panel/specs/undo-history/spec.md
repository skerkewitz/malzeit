# Spec Delta

## ADDED Requirements

### Requirement: One change for a drop in the hierarchy
A drop in the hierarchy (see `hierarchy`) SHALL be one change, with the new place on the board, the frame, the groups and the drawing order of all that went along.

#### Scenario: Undo a drop in the hierarchy
- **WHEN** the user drags the rows of two notes onto another frame and presses Ctrl+Z
- **THEN** both notes are where they were, in their old frame and at their old place in the drawing order
