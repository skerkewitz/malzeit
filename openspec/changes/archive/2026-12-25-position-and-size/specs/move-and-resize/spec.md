## ADDED Requirements

### Requirement: Something tiny
An object can be smaller on the screen than a drag makes it, by a size typed in the inspector or another zoom. It SHALL still show
its frame with the corner handles. A press nearer to its middle than to a handle SHALL move it, without another size.
A side that is smaller than the smallest size of a drag SHALL keep its size until the pointer makes it larger, and SHALL NOT
jump to that size. A polygon that small SHALL show only the handles of its frame.

#### Scenario: Move something tiny
- **WHEN** a rectangle 1 wide and 1 high is selected and the user drags it by its middle
- **THEN** it is at the new place and still 1 by 1

#### Scenario: Make something tiny larger
- **WHEN** a rectangle 1 wide and 1 high is selected and the user drags its bottom right handle 3 pixels to the right and 60 down
- **THEN** it is 4 wide and 61 high
