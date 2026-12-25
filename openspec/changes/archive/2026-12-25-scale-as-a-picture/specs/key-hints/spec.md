## MODIFIED Requirements

### Requirement: The keys of what is going on
While the user draws, moves, resizes or reshapes something, the hint bar SHALL name each key that changes the outcome of that
action and say in a few words what it does. During every drag, also one that selects, erases or moves the view, it SHALL name Escape, which gives the drag up
(see `giving-up`), from the moment the pointer has moved further than in a click. When no key does anything, and when nothing is going on, there SHALL be no hint bar.

#### Scenario: Draw an arrow
- **WHEN** a rectangle is on the board and the user is drawing an arrow
- **THEN** the hint bar says that Shift turns it in steps of 45°, that Ctrl ends it exactly at the pointer and that Escape gives it up, and after the release it is gone

#### Scenario: Only Escape for the pen
- **WHEN** the user draws with the pen
- **THEN** the hint bar names only Escape

#### Scenario: Escape while the view is moved
- **WHEN** the user moves the view with the middle button
- **THEN** the hint bar names only Escape, and after the release or after Escape it is gone

#### Scenario: No hint bar for a click
- **WHEN** the user presses with the pen and does not move the pointer
- **THEN** no hint bar shows

#### Scenario: Move and resize
- **WHEN** the user moves one of two rectangles and then resizes it
- **THEN** the hint bar names Ctrl and Escape while it moves, and Shift, Alt, Ctrl and Escape while it is resized

#### Scenario: The keys of a polygon
- **WHEN** the user sets the first corner of a polygon and then two more
- **THEN** the hint bar names Backspace and Escape from the first corner on, and Enter once the corners enclose something

#### Scenario: Not without an action
- **WHEN** a drawing tool is active and the pointer moves over the board without a press
- **THEN** no hint bar shows

#### Scenario: Move with the keys
- **WHEN** the user moves a rectangle with the arrow keys and then pauses
- **THEN** the hint bar names Shift for steps of 10, and is gone after the pause
