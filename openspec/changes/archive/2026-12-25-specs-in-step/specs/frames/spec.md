# Spec Delta

## MODIFIED Requirements

### Requirement: Name a frame
A double-click on a frame's title or edge, Enter with one frame selected, and Rename in More SHALL open the
name for writing where it stands. Enter, Escape and a click elsewhere SHALL finish it. An empty name
SHALL leave the one it had. The inspector SHALL show the name of the one selected frame to edit, also of
an inner frame, for which a double-click, Enter and More SHALL NOT open it, since the board does not draw it.

#### Scenario: Rename by double-click
- **WHEN** the user double-clicks the title of a frame, types "Login" and presses Enter
- **THEN** the frame is named "Login"

#### Scenario: Rename in the inspector
- **WHEN** a frame is selected and the user writes "Checkout" into Name in the inspector and presses Enter
- **THEN** the frame's title is "Checkout"

#### Scenario: An empty name
- **WHEN** the user opens the name "Login" of a frame, deletes it and presses Enter
- **THEN** the frame is still named "Login"

#### Scenario: Rename an inner frame
- **WHEN** an inner frame is selected, the user presses Enter, and then writes "Till" into Name in the inspector and presses Enter
- **THEN** no field opened on the board, and the frame is named "Till"

#### Scenario: Rename at the edge
- **WHEN** the user double-clicks the right edge of a frame, types "Login" and presses Enter
- **THEN** the frame is named "Login"
