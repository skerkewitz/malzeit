## ADDED Requirements

### Requirement: Position and size
At the top of its settings the inspector SHALL show four fields for the box around the selection: X and Y of its top left
corner, W and H, in board units, rounded to at most one decimal place. They SHALL show for every selection, belong to no
group and not collapse. They SHALL follow the objects while the user or somebody else in the room drags or resizes them.
Showing a value SHALL NOT change the object.

#### Scenario: Read the position and size
- **WHEN** a rectangle with its top left corner at (650, 200), 200 wide and 100 high, is selected
- **THEN** the fields show 650, 200, 200 and 100

#### Scenario: The fields follow a drag
- **WHEN** the user drags a selected rectangle 50 to the right and has not released it yet
- **THEN** X is 50 more

#### Scenario: Somebody else drags it
- **WHEN** Anna has a rectangle selected and Stefan drags it 100 to the right and has not released it yet
- **THEN** X on Anna's page is 100 more

### Requirement: Type a position or a size
A value typed into X or Y SHALL move the selection, and one typed into W or H SHALL scale it from its top left corner, as a
drag does but without snapping, as one change. A size below 1 SHALL become 1, at every zoom. The value
the field shows already SHALL change nothing. A shape that grows with its text SHALL stay as tall as the text needs,
and the field SHALL show the height it got.

#### Scenario: Type an exact size
- **WHEN** a rectangle is selected and the user types 320 into W and presses Enter
- **THEN** it is 320 wide, its top left corner and its height are as before, and one Ctrl+Z makes it as wide as it was

#### Scenario: Type a position
- **WHEN** a rectangle is selected, an edge of another object is 3 further right than the value the user types into X
- **THEN** its left edge is at the typed value

#### Scenario: The shown value again
- **WHEN** a rectangle 100.04 wide is selected and the user types 100 into W, which shows 100
- **THEN** it is 100.04 wide as before, and there is no change to undo for it

#### Scenario: Too small a size
- **WHEN** the user types 0.2 into W for a rectangle, or 0
- **THEN** it is 1 wide, and W shows 1

#### Scenario: The same size at every zoom
- **WHEN** the user types 3 into W at a zoom of 25%, of 100% and of 400%, for a rectangle or for several objects
- **THEN** the selection is 3 wide each time

#### Scenario: A height the text does not fit in
- **WHEN** a shape grows with its text and the user types a height smaller than the text needs
- **THEN** the shape is as tall as its text needs, and H shows that height

### Requirement: Position in a frame
X and Y of an object in a frame SHALL count from the top left corner of the innermost frame it is in, and else from the board's
origin, which never moves. With several objects selected they SHALL count from a frame only when all of them are in it.
While they count from a frame, X and Y SHALL have a light tint, and their tooltip SHALL name the frame. The object itself, also in a file,
SHALL keep its place on the board.

#### Scenario: An object in a frame
- **WHEN** a rectangle at (140, 260) in Frame 1, whose corner is at (100, 200), is selected
- **THEN** X is 40 and Y is 60, both are tinted, and the tooltip says "From the top left corner of Frame 1"

#### Scenario: The frame moves
- **WHEN** the user moves a frame by typing its X, and then selects an object in it
- **THEN** the object went along, and its X and Y are as before

#### Scenario: Out of the frame
- **WHEN** the user drags an object out of its frame
- **THEN** X and Y count from the board's origin, without the tint

#### Scenario: One in the frame and one outside
- **WHEN** an object in a frame and one in no frame are selected
- **THEN** X and Y count from the board's origin

### Requirement: Position and size of several objects
With several objects selected the fields SHALL show the box around all of them, and a typed value SHALL move or scale them
as a whole, with what a drag takes along: what a moved frame holds, and the ends of connectors that stick to the objects.

#### Scenario: Scale two rectangles
- **WHEN** two rectangles in a box 400 wide are selected and the user types 200 into W
- **THEN** each is half as wide, and so is the gap between them

#### Scenario: Move what an arrow sticks to
- **WHEN** an arrow sticks to a rectangle and the user types another X for the rectangle
- **THEN** the arrow still sticks to it and ends at its new place

### Requirement: Position and size of a text
For a single text W SHALL set the width at which its lines wrap, as dragging its side does, and H SHALL scale the text with its size, as
dragging a corner does.

#### Scenario: The width of a text by its field
- **WHEN** a text without a width is selected and the user types half of its width into W
- **THEN** its text size is as before, its lines wrap there, and H is more than before

#### Scenario: The height of a text
- **WHEN** a text is selected and the user types twice its height into H
- **THEN** its text size is twice as large

### Requirement: Position and size that only show
The fields SHALL show their values but take none while the selection is locked, and for a single connector with an end that sticks.
W or H of a selection without a width or without a height, such as a horizontal line, SHALL take none either.

#### Scenario: A stuck arrow
- **WHEN** an arrow with an end that sticks to a rectangle is selected
- **THEN** its fields show its box and take no value

#### Scenario: A horizontal line
- **WHEN** a horizontal line is selected
- **THEN** H shows 0 and takes no value, and X, Y and W take one

### Requirement: Typing with kept proportions
While the selection keeps its proportions, as with a lock that is on or mixed, a value typed into W SHALL change H in the same ratio, and the other way round. Neither
side SHALL become less than 1 through that: the ratio stays, and the typed side is as small as the other one allows. A side that is less than 1 already SHALL NOT grow
when the other is made smaller. The one exception is the width of a single text (see "Position and size of a text").

#### Scenario: Type a width with the lock on
- **WHEN** a rectangle 200 wide and 100 high keeps its proportions and the user types 300 into W
- **THEN** it is 300 wide and 150 high, and typing 50 into H makes it 100 wide

#### Scenario: The other side at the smallest size
- **WHEN** a rectangle 200 wide and 100 high keeps its proportions and the user types 1 into W
- **THEN** it is 2 wide and 1 high, and W shows 2

### Requirement: The lock of texts and diagrams
With only texts and Mermaid diagrams among what can keep its proportions, the lock SHALL be on and SHALL NOT be switched, as they always
keep theirs.

#### Scenario: The lock of a text
- **WHEN** a text is selected
- **THEN** the lock is on and cannot be clicked

## MODIFIED Requirements

### Requirement: Locked objects in the inspector
While the selection is locked, the inspector SHALL say so and offer Unlock in place of the
selection's style, diagram, image and Tidy up. The position and size SHALL show and take no value.

#### Scenario: Unlock in the inspector
- **WHEN** a locked rectangle is selected and the user clicks Unlock in the inspector
- **THEN** the inspector shows the rectangle's colours again, and it can be moved

#### Scenario: Position and size of a locked object
- **WHEN** a locked rectangle is selected
- **THEN** the inspector shows its X, Y, W and H, which take no value, and no lock for the proportions

### Requirement: Keep proportions in the inspector
When the selection holds shapes, images, notes, texts or Mermaid diagrams and is not locked, the inspector SHALL show a
lock beside W and H with the tooltip Keep proportions: on when all of them keep their proportions,
off when none does, and mixed otherwise. A click SHALL switch the setting for all shapes, images and notes
as one change, which Ctrl+Z undoes, and SHALL leave other selected objects as they are; on a mixed lock it SHALL switch it on.

#### Scenario: Keep proportions for two objects
- **WHEN** a rectangle, a note and a pen stroke are selected and the user clicks the lock
- **THEN** the rectangle and the note keep their proportions, nothing changes size, and Ctrl+Z switches it off for both again

#### Scenario: A pasted image
- **WHEN** the user pastes a screenshot and selects it
- **THEN** the lock in the inspector is on

#### Scenario: Mixed
- **WHEN** a square and a rectangle are selected
- **THEN** the lock shows mixed, and a click makes both keep their proportions

### Requirement: Groups in the inspector
Below the position and size the inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
groups in this order: Shape (kinds, corners), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads, where stuck ends stop) and Text (colour, size, font, width of texts, alignment, fit, Markdown or
plain, long lines of code). Only groups and settings that apply SHALL show.

#### Scenario: A shape's settings in groups
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the groups Shape, Fill, Outline and Text, with the text colour in Text and the corners in Shape

#### Scenario: An arrow's settings in groups
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The groups of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline and Text for new shapes, in this order
