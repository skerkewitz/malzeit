## ADDED Requirements

### Requirement: Actions that reach further
Where an action reaches more than what is selected, its name SHALL say so, on the button and in More. When only
frames are selected and hold something that would go with them, Delete SHALL be called Delete frame and contents,
spelled out on its button; with other objects selected too, Delete with frame contents. For a part of
a group, Lock and Unlock SHALL be called Lock group and Unlock group.

#### Scenario: Delete a frame that holds something
- **WHEN** a frame with a rectangle in it is selected, and then an empty frame
- **THEN** the quick bar and More offer Delete frame and contents for the first, and Delete for the second

#### Scenario: Delete a frame and a note beside it
- **WHEN** a frame with a rectangle in it and a note outside are selected
- **THEN** the quick bar and More offer Delete with frame contents

#### Scenario: Lock one of a group
- **WHEN** the user picks one note of a group of two with a double-click and opens More, and then does the same with the whole group selected
- **THEN** More offers Lock group first and Lock then
