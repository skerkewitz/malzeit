# Spec Delta

## MODIFIED Requirements

### Requirement: The grid is not exported
An exported image SHALL NOT show the grid, nor the grids of frames.

#### Scenario: Export with the grid on
- **WHEN** the grid is on and the user exports a board with one rectangle as SVG
- **THEN** the image shows the rectangle alone

#### Scenario: Export a frame with columns
- **WHEN** the user exports a board with a frame that has a grid of red columns as SVG
- **THEN** the image shows the frame with its name, and no columns
