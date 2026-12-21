# Spec Delta

## ADDED Requirements

### Requirement: Frames of older malzeit
A frame saved before format version 11 with a grid SHALL open with one grid of squares of that
size, black at 10% and visible; one saved without a grid SHALL open with none.

#### Scenario: An old frame with a grid
- **WHEN** the user opens a file of format version 10 with a frame that has a grid of 40
- **THEN** the frame has one visible grid, of squares of 40, black at 10%
