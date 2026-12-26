# drawing-style Delta

## ADDED Requirements

### Requirement: A style picked for frames
A line colour, a width, a line style and a fill picked in the inspector SHALL change selected frames as they change shapes; the quick bar
SHALL change frames only when nothing else is selected. A style picked while only frames are selected SHALL change these frames alone: new objects, new frames included, SHALL look as before.

#### Scenario: The next shape after a dark frame
- **WHEN** the user gives a frame a black fill and a red outline, and then draws a rectangle and another frame
- **THEN** the rectangle looks as one drawn before, and the new frame is white with the thin edge
