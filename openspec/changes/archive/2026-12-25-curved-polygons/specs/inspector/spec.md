# Delta: inspector

## ADDED Requirements

### Requirement: Corners of a polygon in the inspector
While a polygon is selected, the inspector SHALL offer Sharp and Smooth, which set all corners of every selected polygon and leave other
objects as they are. Neither SHALL be chosen while the corners differ (see "Smooth and sharp corners" in `move-and-resize`).

#### Scenario: Make all corners smooth
- **WHEN** a polygon with one smooth corner is selected, and the user chooses Smooth in the inspector and then presses Ctrl+Z
- **THEN** neither button is chosen at first, then all corners are smooth and Smooth is chosen, and then only the one is smooth again
