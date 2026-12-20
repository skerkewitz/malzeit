## ADDED Requirements

### Requirement: Bend a connector
When a single connector is selected, dragging its bend handle SHALL bend it: a curve so that it
runs through the pointer, an elbow by moving its middle segment across with the pointer, and a
straight connector by turning it into a curve through the pointer. The handle SHALL sit at the
middle of the arc, of the middle segment, or halfway between the ends; an elbow with only one
turn has none. Resizing a selection SHALL scale a bend with it.

#### Scenario: Bend a straight arrow
- **WHEN** a straight arrow is selected and the user drags its bend handle 80 pixels to one side
- **THEN** the arrow becomes a curve whose middle is 80 pixels off the straight line

#### Scenario: Move the middle of an elbow
- **WHEN** an elbow connector runs from left to right with a vertical middle segment, and the user drags its bend handle 50 pixels to the right
- **THEN** the middle segment is 50 pixels further right and both ends stay where they were
