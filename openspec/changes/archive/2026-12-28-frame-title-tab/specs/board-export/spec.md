# board-export Delta

## ADDED Requirements

### Requirement: Titles in an exported image
An exported image SHALL show the tab of a frame where the board draws one, as at 100% and with the same colours, and nothing in its place where the title is hidden.

#### Scenario: Export a frame with a hidden title
- **WHEN** the user exports a dark frame as SVG, hides its title and exports it again
- **THEN** the first image has a dark tab with the name in white, and the second neither, with 24 units of space above the frame's edge
