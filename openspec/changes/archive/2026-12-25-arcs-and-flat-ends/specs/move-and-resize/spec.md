## ADDED Requirements

### Requirement: Set the ends of an arc by its handles
Dragging the handle at the start or the end of a single selected arc SHALL turn that end about the middle to where the pointer is, in
whole degrees, and with Shift in steps of 15°. The other end and the box SHALL stay as they are. Where both lie on each other, a
drag SHALL take the end. Resizing an arc SHALL keep its angles.

#### Scenario: Turn a gauge up
- **WHEN** an arc from 225° to 0° is selected and the user drags the handle at its end to the right of its middle
- **THEN** it ends at 90°, and its start, its place and its size are as before

#### Scenario: Steps of 15 degrees
- **WHEN** the user drags the end of an arc to about 50° with Shift held
- **THEN** it ends at 45°

#### Scenario: Open a full ring
- **WHEN** a full ring is selected and the user drags the handle on it
- **THEN** its end moves and its start stays

#### Scenario: Give the drag of an arc's end up
- **WHEN** the user drags the end of an arc and presses Escape before the release
- **THEN** the arc is as before and still selected
