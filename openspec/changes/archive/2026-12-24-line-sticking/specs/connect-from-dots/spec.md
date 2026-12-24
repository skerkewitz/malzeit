## MODIFIED Requirements

### Requirement: Drag an arrow from a dot
A drag from a dot SHALL draw a connector from the object's connection point on that side to the pointer.
Released on another object, it SHALL stick there as other ends do (see "Ends snap to connection points"
in `connectors`), and the first object SHALL stay selected. Released on the object it came from, it SHALL
add nothing, whatever lies under, around or beside that object; only what lies on the object SHALL take the end there. Others in a room SHALL see it while it is drawn.

#### Scenario: Connect two shapes
- **WHEN** the user drags from the right dot of a rectangle to the left side of an ellipse
- **THEN** a connector sticks to both, and the rectangle is still selected

#### Scenario: Change of mind
- **WHEN** the user drags from a dot and releases inside the same rectangle
- **THEN** the board is unchanged

#### Scenario: Change of mind on a larger shape
- **WHEN** a small rectangle lies on a large one, and the user drags from a dot of the small one and releases inside the small one
- **THEN** the board is unchanged

#### Scenario: To a shape on the shape
- **WHEN** a small rectangle lies on a large one, and the user drags from a dot of the large one and releases inside the small one
- **THEN** a connector sticks to both

#### Scenario: Seen in a room
- **WHEN** Anna drags an arrow from a dot in a room
- **THEN** Ben sees the arrow before Anna releases the button
