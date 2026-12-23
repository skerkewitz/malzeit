## MODIFIED Requirements

### Requirement: Front and back
Page Up and Bring to front SHALL put the selected objects above all others, Page Down and Send to
back below all others. Shift+Page Up and Bring forward SHALL put them above the next object that
overlaps one of them, Shift+Page Down and Send backward below the next one under them that does.
Several selected objects SHALL keep their order among themselves. With frames, see "The drawing
order in frames" in `frames`. Where nothing would change, the
command SHALL do nothing.

#### Scenario: Bring to front
- **WHEN** a filled rectangle was drawn before a filled ellipse that covers a part of it, and the user selects the rectangle and presses Page Up
- **THEN** the rectangle covers the ellipse

#### Scenario: Send to back
- **WHEN** the ellipse of that board is selected and the user presses Page Down
- **THEN** the rectangle covers the ellipse

#### Scenario: One step
- **WHEN** three filled shapes that overlap were drawn one after the other, with a note elsewhere drawn after the first, and the user selects the first and presses Shift+Page Up
- **THEN** it is above the second shape and below the third

#### Scenario: A group keeps its order
- **WHEN** a group of a rectangle and a text on it is brought to the front
- **THEN** both are above every other object, and the text is still on the rectangle

### Requirement: New objects go on top
An object that is drawn, written, pasted or duplicated SHALL be above every object on the board,
also above those brought to the front. In a frame that has a place of its own in the order it SHALL be
above everything in that frame. A new frame SHALL lie below (see "The drawing order in frames" in `frames`).

#### Scenario: Draw over what is in front
- **WHEN** a filled rectangle was brought to the front and the user draws a filled ellipse over it
- **THEN** the ellipse covers the rectangle
