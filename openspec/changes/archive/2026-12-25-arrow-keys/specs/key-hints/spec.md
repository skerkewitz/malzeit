## MODIFIED Requirements

### Requirement: The keys of the present action
While the user draws, moves, resizes or reshapes something, a line SHALL name each key that changes the outcome of that
action and say in a few words what it does. When no key does, and when nothing is going on, there SHALL be no line.

#### Scenario: Draw an arrow
- **WHEN** a rectangle is on the board and the user is drawing an arrow
- **THEN** the line says that Shift turns it in steps of 45° and that Ctrl ends it exactly at the pointer, and after the release it is gone

#### Scenario: No keys for the pen
- **WHEN** the user draws with the pen
- **THEN** no line shows

#### Scenario: Move and resize
- **WHEN** the user moves one of two rectangles and then resizes it
- **THEN** the line names Ctrl while it moves, and Shift and Ctrl while it is resized

#### Scenario: The keys of a polygon
- **WHEN** the user sets the first corner of a polygon and then two more
- **THEN** the line names Backspace and Escape from the first corner on, and Enter once the corners enclose something

#### Scenario: Not without an action
- **WHEN** a drawing tool is active and the pointer moves over the board without a press
- **THEN** no line shows

#### Scenario: Move with the keys
- **WHEN** the user moves a rectangle with the arrow keys and then pauses
- **THEN** the line names Shift for steps of 10, and is gone after the pause
