## ADDED Requirements

### Requirement: Scale a frame
Scaling a frame (see "What scaling changes" in `move-and-resize`) SHALL scale what it holds and its grids with it.

#### Scenario: Scale a frame with what it holds
- **WHEN** a frame with a grid of columns holds a rectangle and is scaled to 200%
- **THEN** the rectangle is twice as large, twice as far from the frame's corner and still in the frame, and the size, gutter and margin of the columns are twice as large
