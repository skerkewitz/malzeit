## MODIFIED Requirements

### Requirement: Dots while writing
While the text of a shape or note is open for writing with the Select or Lasso tool, however it was opened,
that object SHALL show its dots. A press on one SHALL end writing, keep what was written, select the object
and work as any press on a dot. Enter SHALL stay a line break, and a press elsewhere SHALL work as "What is
selected after writing" in `selection` says.

#### Scenario: On to the next shape while writing
- **WHEN** the user clicks the right dot of a rectangle, types "Two" and, without Escape, clicks the right dot of the new rectangle and types "Three"
- **THEN** three connected rectangles stand in a row, the second says "Two" and the third "Three"

#### Scenario: Drag while writing
- **WHEN** the user double-clicks a rectangle, types "One" and drags from its lower dot onto another rectangle
- **THEN** the rectangle says "One" and is selected, and a connector sticks to both

#### Scenario: Dots follow a growing shape
- **WHEN** the user types lines into a rectangle that grows with its text until it is taller
- **THEN** its lower dot is still 18 pixels below its box

### Requirement: Click a dot for a connected copy
A click on a dot SHALL add a copy of the object 100 canvas units beside it on that side, and a connector
from the object's connection point there to the facing one of the copy. The copy SHALL have the object's
size and look and no text, and SHALL open for writing. After Escape the copy SHALL be the only
selected object, with its own dots.

#### Scenario: Add the next step
- **WHEN** the user clicks the right dot of a red rectangle that says "One", types "Two" and presses Escape
- **THEN** a red rectangle of the same size that says "Two" is 100 units to the right, joined by a connector from the first, and it is selected with its dots

#### Scenario: A copy of a note
- **WHEN** the user clicks the lower dot of a blue note
- **THEN** an empty blue note is below it, connected and open for writing
