# inspector Delta

## ADDED Requirements

### Requirement: Align in the inspector
When at least two selected objects or groups can be aligned (see `layout`), the inspector SHALL show
a button for each way to align and to distribute them, those to distribute disabled below three, and
below them the switch Keep first in place.

#### Scenario: Align in the inspector
- **WHEN** two rectangles are selected and the user presses Align left in the inspector
- **THEN** their left edges are in line, and Distribute horizontally cannot be pressed
