# Spec Delta

## ADDED Requirements

### Requirement: Giving up a drag in the hierarchy
Escape during a drag in the hierarchy (see `hierarchy`) SHALL end the drag without a change, and SHALL leave the panel open and the selection as it was.

#### Scenario: Escape while a row is dragged
- **WHEN** the user drags the row of a note over a frame, presses Escape and releases the button
- **THEN** the board and the selection are as before, and the hierarchy panel is open
