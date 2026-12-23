## ADDED Requirements

### Requirement: Show what a frame will hold
While a frame is drawn or resized, every object that it would hold if the user let go there SHALL be
highlighted, and no other.

#### Scenario: Draw a frame around one of two
- **WHEN** the user draws a frame over the middle of one rectangle and only over the edge of another, and has not released yet
- **THEN** the first is highlighted and the second is not

#### Scenario: Make a frame smaller and see what leaves
- **WHEN** a frame holds two rectangles side by side and the user drags its bottom right corner to between them
- **THEN** both are highlighted when the drag begins, and only the left one before the release
