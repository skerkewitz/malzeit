## MODIFIED Requirements

### Requirement: The pointer shows what a press would do
With Select or Lasso active, the pointer over the board SHALL show what a press or a drag there would do with the
keys that are held, and during a drag what it does. The pointer for moving SHALL show only where the objects
move as a whole. Pressing or releasing Shift or Ctrl (Command on macOS) SHALL change the pointer at once,
without a move of the mouse.

#### Scenario: Shift over an object
- **WHEN** the pointer rests on a filled rectangle that is not selected, and the user holds Shift, clicks and releases Shift
- **THEN** the pointer changes from moving to one with a plus, to one with a minus after the click, and back to moving

#### Scenario: The pointer on a locked object
- **WHEN** the user rests the pointer on a locked rectangle with Select active
- **THEN** the pointer shows a padlock

#### Scenario: The pointer while writing
- **WHEN** a note is open for writing and the user rests the pointer on another object and then on the empty board
- **THEN** the pointer shows that a drag moves that object, and then the normal arrow
