# board-export Delta

## ADDED Requirements

### Requirement: Frames in an exported image
An exported image SHALL show the fill and the outline of frames as the board does at 100%, a thin edge as one unit wide, and SHALL hold all of a thick outline.

#### Scenario: Export a styled frame
- **WHEN** the user exports a frame with a gradient and a dashed outline 24 wide as SVG
- **THEN** the image has the gradient and the dashed line, and reaches 12 units further on each side than the frame, besides its margin
