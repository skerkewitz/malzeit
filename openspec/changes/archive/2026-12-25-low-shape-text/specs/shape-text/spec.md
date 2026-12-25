## ADDED Requirements

### Requirement: Space around the text of a small shape
The space between a shape's edge and its text SHALL be 8 units on every side where the shorter side of the shape is at least 44
units, and 8/44 of the shorter side where that is less, for every kind of shape.

#### Scenario: Half of a low box
- **WHEN** a rectangle 44 high whose text shrinks holds "Gain" and is scaled to 50%
- **THEN** it is 22 high and "Gain" is shown half as large as before

#### Scenario: Resized to the same size
- **WHEN** of two equal rectangles 44 high that hold "Gain" one is scaled to 50% and the other is resized to the same width and height
- **THEN** "Gain" is shown equally large in both
