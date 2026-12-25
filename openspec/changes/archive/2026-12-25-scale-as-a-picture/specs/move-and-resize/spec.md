## MODIFIED Requirements

### Requirement: Resize with the corner handles
Dragging a corner handle of the selection SHALL scale the selected objects from the opposite
corner, following the pointer. Shift SHALL keep the selection's proportions. A selection with a
text, a Mermaid diagram or an object that keeps its proportions SHALL always keep them; a text's
size and a diagram's drawing SHALL scale with it. An image's picture sits in its box by its mode
(see `images`). Line widths SHALL stay unless Alt is held. The selection SHALL stop at a small
size and not turn over.

#### Scenario: Larger rectangle
- **WHEN** a 100 by 100 rectangle is selected and the user drags its bottom right handle 50 pixels right and 100 pixels down
- **THEN** the rectangle is 150 wide and 200 high, with its top left corner where it was

#### Scenario: Note text refits
- **WHEN** a note is made twice as large
- **THEN** its text is laid out again for the new size and still fits inside it

#### Scenario: Text keeps its proportions
- **WHEN** a text of size 24 is selected and the user drags a corner so that the selection becomes twice as wide
- **THEN** the text is size 48, and the selection is twice as wide and twice as high

#### Scenario: Diagram keeps its proportions
- **WHEN** a Mermaid diagram 300 wide and 100 high is selected and the user drags its bottom right handle until the selection is 600 wide
- **THEN** the diagram is 600 wide and 200 high, and its drawing is twice as large

#### Scenario: Image takes any proportions
- **WHEN** an image 400 wide and 300 high that does not keep its proportions is selected and the user drags its bottom right handle 200 pixels left and 200 pixels up
- **THEN** the image is 200 wide and 100 high

#### Scenario: Image keeps its proportions
- **WHEN** an image 400 wide and 300 high that does not keep its proportions is selected and the user holds Shift and drags its bottom right handle until the selection is 200 wide
- **THEN** the image is 200 wide and 150 high, shows the whole picture, and still does not keep its proportions

## ADDED Requirements

### Requirement: Scale with Alt
While Alt is held during the drag of a corner handle, the selection SHALL be scaled as a picture from the opposite corner instead of
being resized. Pressing or releasing Alt SHALL change to the other at once, also while the pointer rests, and the release of the mouse button SHALL keep
what shows. It SHALL snap and stop at the smallest size as resizing in proportion does.

#### Scenario: Scale with Alt
- **WHEN** a rectangle with a line width of 4, a corner radius of 16 and a text of size 24 is selected and the user holds Alt and drags its bottom right handle until it is twice as wide
- **THEN** it is twice as wide and twice as high with its top left corner where it was, its line width is 8, its corner radius 32 and its text size 48

#### Scenario: Alt during the drag
- **WHEN** the user drags a corner handle only to the right, presses Alt while the pointer rests, and releases Alt again
- **THEN** the selection is scaled in proportion with its line width while Alt is held, and after that is only wider, with the line width it had

### Requirement: Scale by a percentage
Scale… in the More menu (see `quick-bar`) SHALL scale the bar's objects about their middle by a typed percentage. The board SHALL show the result
while the percentage is typed, for the user alone, and Enter SHALL make it a change. Escape or a press elsewhere SHALL leave
the objects as they were. A percentage SHALL count from 1 to 10000, and one SHALL NOT make a selection smaller than 1 unit on its longer side.

#### Scenario: Scale to twice the size
- **WHEN** a rectangle 100 wide and 100 high with a line width of 2 is selected and the user chooses Scale… in More, types 200 and presses Enter
- **THEN** the board shows it at twice its size before Enter, and after it the rectangle is 200 wide and 200 high about the same middle with a line width of 4

#### Scenario: Close without scaling
- **WHEN** the user opens Scale…, types 300 and presses Escape
- **THEN** the popover is closed, the rectangle shows as before and is still selected, and there is nothing new to undo

### Requirement: What scaling changes
Scaling SHALL multiply every length of the selected objects by one factor: their boxes and points, line widths, corner radii, the text sizes of texts, shapes
and connectors, the width of texts, control points, and the crop of an image. Angles, shares, colours and line styles SHALL stay, and
an object at an angle SHALL keep its angle. Notes, diagrams and images SHALL scale as in resizing in proportion. Corners as round as they can be SHALL
stay so. Locked objects SHALL be left out.

#### Scenario: A knob of several objects
- **WHEN** a group of a circle, an arc, a line and a text is scaled to 50%
- **THEN** every place, size, line width and text size in it is half of what it was, and the angles of the arc are the same

#### Scenario: Scale something at an angle
- **WHEN** a rectangle at 30° is scaled with Alt at a corner handle
- **THEN** both of its sides and its line width grow by the same factor, it is still at 30°, and its opposite corner is where it was

#### Scenario: A locked object is not scaled
- **WHEN** a frame that holds a rectangle and a locked rectangle is scaled to 200%
- **THEN** the locked rectangle is as it was

### Requirement: Limits while scaling
A line width, text size, corner radius or grid that reaches the smallest or largest value it can have SHALL stop there while the rest goes on. Within one drag
the values SHALL follow from those at its start. Scaling down and up again in two steps can therefore leave other values where a limit was
reached.
The space between the edge of a shape or note and its text is fixed and SHALL stay, so in something small a text can be shown smaller than its size, as after resizing.

#### Scenario: A thin line stays at its limit
- **WHEN** a rectangle with a line width of 1 is dragged with Alt to a quarter of its size and, in the same drag, back to its full size
- **THEN** its line width is 0.5 at the quarter and 1 again at the end

### Requirement: Scale in a room
A scaling SHALL reach the others in a room as other changes of the objects do.

#### Scenario: Scale in a room
- **WHEN** Stefan scales a rectangle to 200% in a room with Anna
- **THEN** Anna sees nothing of the percentage while he types it, and after Enter the rectangle at twice its size and line width
