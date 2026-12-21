# board-export Delta

## ADDED Requirements

### Requirement: The grid is not exported
An exported image SHALL NOT show the grid.

#### Scenario: Export with the grid on
- **WHEN** the grid is on and the user exports a board with one rectangle as SVG
- **THEN** the image shows the rectangle alone
