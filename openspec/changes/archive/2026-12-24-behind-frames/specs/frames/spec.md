## MODIFIED Requirements

### Requirement: Behind a frame
An object that is sent below all others SHALL lie behind the frames beside it. What lies behind a frame SHALL be
neither picked nor opened for writing nor erased nor stuck to through the frame; what sticks out SHALL be. A box or a
lasso SHALL pass over an object that frames hide wholly, and pick one of which some part can be seen, a group when
some part of it can be. What a frame holds is not behind it.

#### Scenario: Send an object behind a frame
- **WHEN** a filled rectangle half on a frame without being in it is sent to the back, and the user then clicks on the half the frame covers
- **THEN** only the half outside the frame is seen, and the click does not pick the rectangle

#### Scenario: A box over what a frame hides
- **WHEN** a frame that holds a note hides one rectangle and half of another, and the user drags a box around all of them and presses Delete
- **THEN** the note and the half hidden rectangle are gone, and the hidden one is still on the board

#### Scenario: A lasso over what a frame hides
- **WHEN** the user draws a loop with Alt held around the same objects
- **THEN** the note and the half hidden rectangle are selected, and the hidden one is not

#### Scenario: Write over what a frame hides
- **WHEN** a frame hides a note and a text, and the user clicks over the note with the note tool, types, and does the same over the text with the text tool
- **THEN** a new note and a new text are there, and the hidden ones are unchanged
