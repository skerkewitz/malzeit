# frames Delta

## ADDED Requirements

### Requirement: The tab of a frame
The board SHALL draw the name of an outer frame in a tab: a box that stands on the outer side of the frame's upper edge at its left end, as high on
the screen at every zoom, as wide as the name needs, and with the name cut to the frame's width. Where not even one letter fits, there SHALL be no tab.

#### Scenario: A narrow frame
- **WHEN** a frame is too narrow for its name, and the user then zooms out until not one letter fits
- **THEN** the name ends in dots in a tab no wider than the frame, and then there is no tab

### Requirement: The colour of a frame's tab
The tab SHALL have the colour of the frame's outline once that is no thin edge any more, else that of its fill, and grey where the fill is white or None. Of a
gradient it SHALL be the first colour. The tab SHALL let nothing show through, a see-through colour SHALL look as it does on white, and the name SHALL be white on a dark colour and black on
others and where white could not be read.

#### Scenario: The tab takes the outline's colour
- **WHEN** a frame has a light blue fill, and the user then gives it a wide orange outline
- **THEN** its tab is light blue with a black name at first, and then orange with a white name, right on the outline

#### Scenario: A tab without a colour to take
- **WHEN** a frame has None as its fill, and another a light blue fill and None as its outline
- **THEN** the first has a grey tab and the second a light blue one, both with a black name

#### Scenario: A tab with a see-through colour
- **WHEN** a frame with a gradient that begins in a half see-through dark blue lies on a black rectangle
- **THEN** its tab is blue as on white, nothing black shows in it, and its name can be read

### Requirement: Hide the title of a frame
The title of an outer frame SHALL be hidden and shown again in the inspector (see "Frame details" in `inspector`), for everybody in the room, as one change
that can be undone. A frame whose title is hidden SHALL have no tab, and SHALL be picked at its edge. An inner frame SHALL keep the setting for when it is taken out.

#### Scenario: Hide a title and show it again
- **WHEN** a frame is selected, the user presses Hide title in the inspector, clicks where the tab was and then on the frame's edge, and presses Show title
- **THEN** the tab goes, the first click picks nothing, the second the frame, and the tab is back

#### Scenario: A hidden title in a room
- **WHEN** Anna and Stefan are in a room and Anna hides the title of a frame
- **THEN** Stefan's board shows no tab at it either

#### Scenario: Rename with a hidden title
- **WHEN** the title of the selected frame is hidden, the user presses Enter, and then writes "Login" into Name in the inspector and presses Enter
- **THEN** no field opened on the board, the frame is named "Login", and More has no Rename

#### Scenario: Out of the outer frame with a hidden title
- **WHEN** a frame whose title is hidden is in another one and the user drags it out
- **THEN** it still has no tab

## MODIFIED Requirements

### Requirement: How a frame looks
A frame SHALL be an area, white with a thin grey edge until it is given another fill or outline, with its name in a tab above its top left corner (see "The tab of a frame"). The board SHALL NOT draw the title of an inner
frame, one that is in another frame; the frame keeps its name. What sticks out of a frame SHALL stay
visible.

#### Scenario: Below what is drawn
- **WHEN** a red filled rectangle is on the board and the user draws a frame around it
- **THEN** the rectangle is still seen in red

#### Scenario: The title when zoomed out
- **WHEN** the user zooms out to 25%
- **THEN** the frame's title is as high on the screen as at 100%

#### Scenario: The title of an inner frame
- **WHEN** the user drags the frame "Till" into the frame "Shop", and then out of it
- **THEN** the title of Till is not drawn while it is in Shop, and is drawn again afterwards

### Requirement: Pick and move a frame
A press on a frame's tab, where one is drawn, or edge SHALL pick the frame; inside it, clicks and drags SHALL do what they
do on the empty board. Moving a frame SHALL move everything it holds, through all
levels, locked objects as well, and take in nothing it is moved over. A connector end stuck to something outside SHALL stay there. A box or
lasso SHALL pick a frame when all of it is inside.

#### Scenario: A box in a frame
- **WHEN** a frame holds two notes and the user drags a box around them that starts on an empty place in the frame
- **THEN** the two notes are selected and the frame is not

#### Scenario: Move over an object
- **WHEN** the user moves an empty frame over a rectangle and then moves the frame on
- **THEN** the rectangle is where it was

#### Scenario: An arrow out of a frame
- **WHEN** an arrow joins a rectangle in a frame with one outside, and the user moves the frame
- **THEN** the arrow still sticks to both rectangles

#### Scenario: A locked picture in a frame
- **WHEN** a rectangle in a frame is locked and the user moves the frame
- **THEN** the rectangle moves along and is still locked

#### Scenario: Where an inner frame's title would be
- **WHEN** the user clicks above the top left corner of an inner frame, and then on its edge
- **THEN** the first click does not pick it, and the second does

#### Scenario: A press beside the name
- **WHEN** the user clicks on the tab of a frame left of the first letter, and then drags from there
- **THEN** the click picks the frame, and the drag moves it with what it holds

### Requirement: Name a frame
A double-click on a frame's title or edge, Enter with one frame selected, and Rename in More SHALL open the
name for writing where it stands. Enter, Escape and a click elsewhere SHALL finish it. An empty name
SHALL leave the one it had. The inspector SHALL show the name of the one selected frame to edit, also of
an inner frame and of one whose title is hidden, for which a double-click, Enter and More SHALL NOT open it, since the board does not draw it.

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

### Requirement: Behind a frame
An object that is sent below all others SHALL lie behind the frames beside it. What lies behind a frame or its tab SHALL be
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

#### Scenario: A note behind a tab
- **WHEN** a frame was brought to the front, its tab covers a small note, and the user clicks there and then erases there
- **THEN** the click picks the frame, and the note is still on the board

### Requirement: The fill of a frame
The fill of a frame SHALL be a colour, a gradient or None, white until it is changed. With None, or where a colour is see-through, what lies
behind the frame SHALL show, the board's grid too, which nothing in the frame SHALL snap to. Its grids SHALL be drawn over the fill. Another fill or outline
SHALL change nothing of what the frame holds.

#### Scenario: A dark frame
- **WHEN** a frame that holds a red rectangle is selected and the user gives it a black fill
- **THEN** the frame is black, the rectangle is as it was, and both move together

#### Scenario: A frame without a fill in a frame
- **WHEN** a frame lies in a light blue one and the user picks None as its fill
- **THEN** light blue shows in it, and its edge is still seen
