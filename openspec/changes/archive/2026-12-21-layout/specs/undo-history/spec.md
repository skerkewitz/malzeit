# undo-history Delta

## ADDED Requirements

### Requirement: Aligning in the history
Aligning and distributing SHALL each be one change, with the connectors that follow. Switching
snapping to objects SHALL be none; the grid is the board's (see `layout`).

#### Scenario: Undo an alignment
- **WHEN** three rectangles were aligned left and the user presses Ctrl+Z
- **THEN** all three are where they were
