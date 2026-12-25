## ADDED Requirements

### Requirement: The text of a shape at an angle
How a text fits its shape, wraps and lets it grow SHALL be worked out as if the shape were upright. While the text of a shape at an
angle is written, its field SHALL be upright, at the middle of the place the text has in the turned shape and at the size it has; the
shape SHALL stay at its angle without its text meanwhile. A shape that grows SHALL keep its own upper left corner where it is on
the board.

#### Scenario: Write in a shape at an angle
- **WHEN** the user double-clicks a rectangle at 90°, writes a word and presses Escape
- **THEN** the field was upright at the middle of the rectangle, and the word stands in the rectangle at 90°

#### Scenario: A shape at an angle grows with its text
- **WHEN** a rectangle at 90° with Grow gets more lines than fit
- **THEN** it is higher in its own directions, and the corner that is its upper left one is where it was
