# Spec Delta

## MODIFIED Requirements

### Requirement: Choose what comes at the end
When a connector dragged from a dot is released on the empty board, a menu SHALL offer Same again, Text,
Note and the shapes of the shape tool. A pick SHALL add that object at the end, open for writing,
with the connector stuck to its facing connection point. Enter SHALL pick Same again. A new shape SHALL
have the size of the first object, and its look when that is a shape. Square, Circle and Double
circle SHALL be as wide and as high as the first object's shorter side.

#### Scenario: Pick a cloud
- **WHEN** the user drags from the lower dot of a rectangle straight down to the empty board and picks Cloud
- **THEN** a cloud of the rectangle's size is there, open for writing, and the connector ends at the top of its outline

#### Scenario: Same again
- **WHEN** the menu is open for an arrow from a green note and the user presses Enter
- **THEN** an empty green note is at the arrow's end, open for writing

#### Scenario: A text at the end
- **WHEN** the user picks Text in the menu, types "later" and presses Escape
- **THEN** the text "later" is at the connector's end, and the connector sticks to it

#### Scenario: Pick a circle
- **WHEN** the user drags from the right dot of a rectangle 200 wide and 80 high to the empty board and picks Circle
- **THEN** a circle 80 wide and 80 high is at the connector's end
