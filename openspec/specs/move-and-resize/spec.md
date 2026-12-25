# move-and-resize Specification

## Purpose

Rearranging what is on the board: moving objects to another place and making them larger or
smaller, without drawing them again.

## Requirements

### Requirement: Move by dragging
With the Select or Lasso tool, dragging a selected object SHALL move every selected object by
the same distance, following the pointer and snapping (see `layout`). Dragging an object that is not selected SHALL first
make it the only selected object and then move it. A press and release that moves the pointer
less than 3 screen pixels SHALL NOT move anything.

#### Scenario: Move a note
- **WHEN** the user drags a note 100 pixels to the right with the Select tool
- **THEN** the note is 100 canvas units further right at 100% zoom, and still selected

#### Scenario: Move two objects
- **WHEN** a stroke and a rectangle are selected and the user drags the stroke
- **THEN** the stroke and the rectangle move together

### Requirement: Resize with the corner handles
Dragging a corner handle SHALL resize the selected objects from the opposite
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

### Requirement: Move the end of a line or arrow
When a single line or arrow is selected, dragging the handle on one of its ends SHALL move that
end and leave the other one where it is. Shift SHALL turn the line in steps of 45°. The handle of an end
that sticks inside an object SHALL be where the line is seen to end, with a small dot where it sticks. A press
within 12 screen pixels of an end's handle SHALL take it, unless another handle is nearer. A click without a
drag SHALL change nothing.

#### Scenario: Longer arrow
- **WHEN** an arrow is selected and the user drags its end handle 100 pixels further
- **THEN** the arrow's start stays and its end is at the new place, with the head there

#### Scenario: Take an arrow off a centre
- **WHEN** an arrow runs from the centre of one circle to the centre of another, and the user selects it and drags its head to an empty place
- **THEN** its end is at that place and no longer sticks, and its start still does

#### Scenario: A click on the head
- **WHEN** an arrow that ends at the centre of a circle is selected and the user clicks its head
- **THEN** its end still sticks at the centre

### Requirement: Shape a connector with control points
When a single straight or curved connector is selected, dragging the handle in the middle of a
segment SHALL make a new control point there that follows the pointer, dragging a control
point's handle SHALL move that point, and a double-click on it SHALL remove the point. A click
without a drag SHALL change nothing.
An elbow is shaped by its segments instead (see "Shape an elbow by its segments"). Resizing a
selection SHALL scale the control points and the elbow's segments with it.

#### Scenario: Bend a straight arrow
- **WHEN** a straight arrow is selected and the user drags the handle in its middle 80 pixels to one side
- **THEN** the arrow runs in two straight segments through a control point 80 pixels off the straight line, with a sharp corner there

#### Scenario: A second point
- **WHEN** a straight arrow has one control point, and the user drags the handle of the segment between that point and its end 60 pixels to one side
- **THEN** the arrow runs through two control points in three straight segments

#### Scenario: Move a point
- **WHEN** a connector with one control point is selected and the user drags that point's handle 40 pixels down
- **THEN** the point is 40 pixels lower, and the connector's ends stay where they were

#### Scenario: Remove a point
- **WHEN** a straight arrow with one control point is selected and the user double-clicks that point's handle
- **THEN** the arrow is straight again

#### Scenario: Move the middle of an elbow
- **WHEN** an elbow connector runs from left to right with a vertical middle segment, and the user drags the handle of that segment 50 pixels to the right
- **THEN** the middle segment is 50 pixels further right and both ends stay where they were

### Requirement: Where a connector's handles sit
The handle of a segment SHALL sit halfway along the part of the segment that is drawn, and SHALL
be left out on a segment shorter than 32 screen pixels, but not on an elbow's inner segments,
which show theirs however short they are. A handle that a text of the connector would cover SHALL show
just below that text and work as at its place, so that the text can be dragged and opened.

#### Scenario: Handles on a short segment
- **WHEN** a straight arrow 200 pixels long has a control point 20 pixels from its end, and the arrow is selected
- **THEN** its long segment shows a segment handle and the 20-pixel segment shows none

#### Scenario: A handle under the text
- **WHEN** a straight arrow with the text "reads" is selected and the user drags the handle below the text 60 pixels down
- **THEN** the arrow runs through a new control point 60 pixels below its middle, and "reads" is still on its line

### Requirement: Reshape a stuck connector by dragging it
Dragging the body of a single selected straight or curved connector with a stuck end SHALL make
a control point where it was grabbed, which follows the pointer, instead of moving the
connector; its ends stay where they stick. On such an elbow the drag SHALL move the segment it
was grabbed by, as that segment's handle does. A connector with no stuck end
SHALL move as a whole. For a drag that starts on a text of it, see `connector-text`.

#### Scenario: A slip on a connected arrow
- **WHEN** an arrow runs between two rectangles, the user selects it and drags it 5 pixels by a slip of the mouse
- **THEN** both ends still stick, and the arrow has a corner 5 pixels off where it was grabbed

#### Scenario: Drag a connected elbow
- **WHEN** an elbow runs from the right side of one rectangle to the left side of a lower rectangle further right, and the user selects it and drags its vertical middle segment 40 pixels to the right
- **THEN** the middle segment is 40 pixels further right and both ends still stick

#### Scenario: Drag an arrow stuck at one end
- **WHEN** an arrow runs from a rectangle to an empty spot, and the user selects it and drags its middle 50 pixels down
- **THEN** its start still sticks to the rectangle, its end stays where it was, and it runs through a new control point

#### Scenario: Drag an elbow with one turn
- **WHEN** an elbow leaves a rectangle to the right and turns down once into the top of another one, and the user selects it and drags its first segment 60 pixels up
- **THEN** both ends still stick, and it runs out of the rectangle, up, across and down into the other one

### Requirement: Shape an elbow by its segments
When a single elbow is selected, each of its segments SHALL have a handle that moves the segment
across, horizontal ones up and down, vertical ones sideways, while the ends stay and every
segment stays horizontal or vertical. Moving the first or last segment SHALL add the segments
that lead from the end to it. A click without a drag SHALL change nothing.

#### Scenario: Around a box in the way
- **WHEN** an elbow runs straight from one rectangle to another through a box between them, and the user drags its handle up above the box
- **THEN** it runs out of the first rectangle, up, across above the box, down and into the second one, in five segments

#### Scenario: The first segment of a free elbow
- **WHEN** an elbow with no stuck end runs right, down and right, and the user drags the handle of its first segment 60 pixels up
- **THEN** it goes up from its start and then runs as before from there, in four segments

### Requirement: Join an elbow's segments
A segment of an elbow moved within 6 screen pixels of the line of a parallel neighbour SHALL line
up with it, and when it is let go there the two SHALL be one segment, without the ones between
them.

#### Scenario: Back to three segments
- **WHEN** the user has dragged the first segment of a stuck elbow up, and drags it back down to 4 pixels from where it was
- **THEN** the elbow runs as it did before the first drag

### Requirement: Keep proportions
Shapes, images and notes SHALL have a setting, Keep proportions. While it is on, every resize of
the object SHALL keep the ratio of its width to its height, as if Shift were held, and a
selection that holds such an object SHALL keep the selection's proportions. Switching the setting
on or off SHALL NOT change the size. Shift SHALL NOT switch it on.

#### Scenario: A rectangle keeps its proportions
- **WHEN** a rectangle 200 wide and 100 high that keeps its proportions is selected and the user drags its bottom right handle 100 pixels right, without Shift
- **THEN** the rectangle is 300 wide and 150 high

#### Scenario: A selection with a square
- **WHEN** a square that keeps its proportions and a rectangle 200 wide and 100 high that does not are selected and the user drags the bottom right handle only to the right
- **THEN** the selection keeps its proportions, the square stays a square, and the rectangle is still twice as wide as high

### Requirement: Kept proportions in a room
A resize SHALL send an object's place and size as one change, so that when two people resize the
same object at the same time, every board ends with the size one of them gave it, never with the
width of one and the height of the other.

#### Scenario: Two resize one circle
- **WHEN** two people in a room resize the same circle at the same time, one to 100 by 100 and the other to 300 by 300
- **THEN** both boards show the same circle, 100 by 100 or 300 by 300

### Requirement: The first press selects a stuck connector
A press on the line of a connector with a stuck end that is not selected SHALL only select it, whatever the
mouse does before the release. A drag that starts on its text SHALL slide the text at once.

#### Scenario: A slip while selecting
- **WHEN** an arrow runs between two rectangles and is not selected, and the user presses on it and moves 5 pixels before the release
- **THEN** the arrow is selected and runs as before

### Requirement: The sides of a text
When a single text is selected, dragging the left or right side of its frame SHALL set its width (see "The width of a
text" in `text-tool`): the opposite side stays, the text size stays, and the height follows from the lines. The side
SHALL snap as a resized edge does (see `layout`), and the width SHALL NOT become less than the text size. A click on a
side SHALL change nothing, and a double-click SHALL take the width away.

#### Scenario: Make a caption narrower
- **WHEN** a text without a width is selected and the user drags its right side to half its length
- **THEN** its left side and its size are as before, its lines wrap at the new width, and Ctrl+Z makes it one line again

#### Scenario: Drag the left side
- **WHEN** a text with a width is selected and the user drags its left side 40 pixels to the left
- **THEN** the text is 40 wider, and its right side is where it was

#### Scenario: A side snaps
- **WHEN** the user drags the right side of a text to 4 pixels short of the right edge of a rectangle below it
- **THEN** the right edges are in line

#### Scenario: Take the width away at a side
- **WHEN** a text with a width is selected and the user double-clicks its right side
- **THEN** the text has no width, its lines break only where typed, and it is not open for writing

### Requirement: The width of a text at a corner
Dragging a corner SHALL scale the width of a text with its size, so that the lines break where they did.

#### Scenario: A corner scales the width
- **WHEN** a text of size 24 with a width of 200 is selected and the user drags a corner until the selection is twice as wide
- **THEN** the text has the size 48 and a width of 400, and its lines break where they did

### Requirement: Shape a polygon by its corners
When a single polygon is selected, dragging the handle on a corner SHALL move that corner, snapped as the corner of a
drawn box unless Ctrl is held. Dragging the handle in the middle of a side SHALL make a new corner there that follows the
pointer. A double-click on a corner SHALL remove it, unless only three are left, and SHALL never open the text. The other
corners SHALL stay where they are, and the box SHALL fit the corners again.

#### Scenario: Move a corner out of the box
- **WHEN** a triangle with the corners (300, 500), (400, 300) and (500, 500) is selected and the user drags the corner on the right to (600, 560)
- **THEN** its box is 300 wide and 260 high, and its other corners are where they were

#### Scenario: Add a corner
- **WHEN** a triangle is selected and the user drags the handle in the middle of its lower side 80 pixels down
- **THEN** it has four corners, the new one 80 pixels below that side

#### Scenario: Remove a corner
- **WHEN** a polygon with four corners is selected and the user double-clicks one of them
- **THEN** it has the other three, and no text is open

#### Scenario: Three corners stay
- **WHEN** a triangle is selected and the user double-clicks a corner
- **THEN** it is unchanged, and no text is open

#### Scenario: Resize a polygon
- **WHEN** a triangle is selected and the user drags the lower right handle of its frame so that it is twice as wide
- **THEN** its corners are twice as far apart from left to right and as high as before

### Requirement: Where a polygon's handles sit
A side shorter than 32 screen pixels, and any side of a polygon with 100 corners, SHALL have no handle in its middle. The
frame of a polygon SHALL be further out than that of other objects, so that its handles are clear of the corners'.

#### Scenario: Handles on a short side
- **WHEN** a polygon with sides of 200, 200 and 20 pixels is selected
- **THEN** the long sides have a handle in their middle and the short one has none

### Requirement: Connectors at a polygon
While a corner is moved, added, removed or switched between sharp and smooth, an end of a connector stuck to the polygon SHALL stay at its place on the
board as long as that is inside the outline, and else go to the nearest place on the outline. An end at the
centre SHALL stay at the centre of the box. All SHALL still stick.

#### Scenario: An arrow at a corner that moves away
- **WHEN** an arrow ends on the right side of a polygon and the user drags the corner there 100 pixels to the left
- **THEN** the arrow still sticks and ends on the new outline

#### Scenario: An arrow at a side that curves
- **WHEN** an arrow ends on a straight side of a polygon and a corner beside it is made smooth, so that the outline there runs further in
- **THEN** the arrow still sticks and ends on the new outline

### Requirement: The nearest handle of a connector
Of all handles of a selected connector in reach of the pointer, those of its ends, its control points and its segments,
a press SHALL take the nearest, and the pointer SHALL show that one. A double-click SHALL remove a control point only
where a press would take it.

#### Scenario: The start of a short arrow
- **WHEN** an arrow 10 pixels long is selected and the user presses on its start and drags it 100 pixels down
- **THEN** its start is at the new place, and its end where it was

### Requirement: Something tiny
An object can be smaller on the screen than a drag makes it, by a size typed in the inspector or another zoom. It SHALL still show
its frame with the corner handles. A press nearer to its middle than to a handle SHALL move it, without another size.
A side that is smaller than the smallest size of a drag SHALL keep its size until the pointer makes it larger, and SHALL NOT
jump to that size. A polygon that small SHALL show only the handles of its frame.

#### Scenario: Move something tiny
- **WHEN** a rectangle 1 wide and 1 high is selected and the user drags it by its middle
- **THEN** it is at the new place and still 1 by 1

#### Scenario: Make something tiny larger
- **WHEN** a rectangle 1 wide and 1 high is selected and the user drags its bottom right handle 3 pixels to the right and 60 down
- **THEN** it is 4 wide and 61 high

### Requirement: Move with the arrow keys
With the Select or Lasso tool, an arrow key SHALL move the selection by 1 canvas unit in its direction, and with Shift by 10 (see "Shift and Ctrl
change a step" in `keyboard-shortcuts`), at every zoom and without snapping. A key held down SHALL go on moving. While an image is cropped, an arrow key SHALL end that first.

#### Scenario: One unit and ten
- **WHEN** the grid is on, the zoom is not 100%, a rectangle is selected, and the user presses the right arrow key and then Shift and the down arrow key
- **THEN** the rectangle is 1 canvas unit further right and 10 further down

### Requirement: What the arrow keys move
The arrow keys SHALL move what a drag of the selection moves, with the same effect on groups, frames and stuck ends. Locked objects SHALL stay, and
so SHALL a connector with a stuck end that is selected alone.

#### Scenario: What goes along
- **WHEN** a frame with a note and a group beside it are selected, an arrow leads from the note to a rectangle that is not, and the user presses an arrow key
- **THEN** the frame, the note and the group move by one step, and the arrow still sticks to the note and to the rectangle, which stays

#### Scenario: Locked and stuck
- **WHEN** a locked note, or an arrow that sticks to a shape, is selected alone and the user presses the arrow keys
- **THEN** it stays where it is, and the arrow still sticks

### Requirement: Where the arrow keys do not move anything
The arrow keys SHALL do nothing to the board during a drag, in Zen Mode and on the viewing page (see `page-layout`), and SHALL keep their own
meaning in a field, an open menu, an editor and a focused control.

#### Scenario: The keys belong to something else
- **WHEN** a note is selected and the user presses arrow keys while writing in it, in the open More menu, on a focused button, during a drag of the note, or in Zen Mode
- **THEN** the keys do not move the note

### Requirement: A run of arrow keys
Presses of the arrow keys that follow each other SHALL be one move, also in different directions and with and without Shift. It SHALL end half a
second after the last arrow key was released, or before that when the user does anything else. In a room the others SHALL see each step as it
happens (see "Changes reach everyone as they happen" in `shared-board`).

#### Scenario: Steps in a room
- **WHEN** Stefan holds an arrow key with a note selected
- **THEN** Anna sees the note move while he holds it, and her board gets one change after he lets go

### Requirement: Frames and a run of arrow keys
When a run of arrow keys ends, the objects SHALL belong to the frame they are in then (see `frames`), as after a drag. Until then the frame they
would go into SHALL be highlighted.

#### Scenario: Past a frame
- **WHEN** the user holds an arrow key until a note has gone across a frame and out at its other side
- **THEN** the note is in no frame, and one Ctrl+Z puts it back

#### Scenario: Into a frame
- **WHEN** the user moves a note with the arrow keys until its middle is in a frame, and pauses
- **THEN** the note belongs to the frame

### Requirement: What can be rotated
The selection SHALL be rotatable when it holds at least one image, shape or text and nothing but these, pen strokes, lines and arrows, none
of them locked. An image, a shape of any kind and a text SHALL keep how far they are turned as their angle, clockwise about their middle; strokes and connectors SHALL turn by
their points. The text in a shape SHALL turn with it. Notes, diagrams and frames SHALL always stay upright.

#### Scenario: A note stays upright
- **WHEN** an image and a note are selected
- **THEN** there is no rotate handle, More has neither Rotate right nor Rotate left, and Shift+R changes nothing

#### Scenario: A stroke on a photo
- **WHEN** a photo and a pen stroke that circles something on it are selected and the user rotates them
- **THEN** the stroke still circles the same thing on the photo

#### Scenario: Rotate a shape with its text
- **WHEN** a rectangle with a text is selected and the user presses Shift+L
- **THEN** the rectangle is on its side about the same middle, and its text runs upwards in it

#### Scenario: Shapes and texts turn as a whole
- **WHEN** a rectangle, a text beside it and an arrow between them are selected and the user presses Shift+R
- **THEN** the text is below the rectangle, both are turned by 90°, and the arrow still runs between them

### Requirement: Rotate by the handle
A selection that can be rotated SHALL have a round rotate handle a little above the middle of the selection border's top edge. Dragging it SHALL
rotate the selection about its middle, following the pointer to a tenth of a degree, and the angle SHALL show beside the handle. With Shift
the angle of a single object SHALL go in steps of 15°, and that of several objects in steps of 15° from where they were. The
whole drag SHALL be one change in the history. Several objects SHALL turn as a whole.

#### Scenario: Rotate freely
- **WHEN** an image is selected and the user drags its rotate handle a quarter of the way round to the right and a little further
- **THEN** the image lies at that angle, its middle where it was, and one Ctrl+Z puts it back

#### Scenario: Steps of 15 degrees
- **WHEN** an image lies at an angle of 7° and the user drags the rotate handle with Shift held
- **THEN** its angle is always a multiple of 15°

#### Scenario: Rotate two images
- **WHEN** two images side by side are selected and the user drags the rotate handle to the right of them with Shift held
- **THEN** one is below the other, each turned by 90°

#### Scenario: Escape during a rotation
- **WHEN** the user drags the rotate handle and presses Escape before the release
- **THEN** the image lies as before the drag and is still selected, and there is no change to undo for it

### Requirement: Rotate by 90 degrees
Rotate right (Shift+R) and Rotate left (Shift+L) SHALL rotate the selection by 90° about its middle, clockwise and
counterclockwise, each as one change. Four turns the same way SHALL give what was there before.

#### Scenario: Rotate right
- **WHEN** an image 400 wide and 300 high is selected and the user presses Shift+R
- **THEN** it takes a place 300 wide and 400 high about the same middle, and the top of its picture is at the right

#### Scenario: Four turns
- **WHEN** the user presses Shift+R four times, or once Shift+R and once Shift+L
- **THEN** the image is as before

### Requirement: Resize something at an angle
A single object at an angle that is no multiple of 90° SHALL be resized along its own sides by the handles at its corners, the
opposite corner staying where it is, without snapping. A selection of several objects with one of them SHALL keep its proportions. An object
at a multiple of 90° SHALL be resized as an upright one.

#### Scenario: Along its own sides
- **WHEN** an image that lies at 30° and does not keep its proportions is selected and the user drags its bottom right corner outwards along its lower side
- **THEN** it is wider along that side, as high as before and at 30°, and its opposite corner is where it was

#### Scenario: Resize an image on its side
- **WHEN** an image that does not keep its proportions is turned by 90° and the user drags its bottom right handle 50 pixels down
- **THEN** it is 50 higher on the board and as wide as before

#### Scenario: One at an angle among others
- **WHEN** an image at 30° and an arrow are selected and the user drags a corner only to the right
- **THEN** the selection keeps its proportions

### Requirement: The rotate handle of a shape
The rotate handle of a single shape SHALL be further out than the connect dot at the same side, so that a press on either means only that one.

#### Scenario: Turn the pointer of a knob
- **WHEN** a small bar is selected and the user drags its rotate handle
- **THEN** the bar follows the pointer to any angle, and no connector starts at the connect dot below the handle

### Requirement: New objects start upright
A new shape or text SHALL be upright, whatever was turned before it.

#### Scenario: Draw a shape after rotating one
- **WHEN** the user turns a rectangle by 30° and then draws another one
- **THEN** the new rectangle is upright

### Requirement: The sides of a text at an angle
The left and right side of a text at an angle SHALL be those where its lines begin and end, and a drag on one SHALL set the width along
the lines, the opposite side staying where it is. The side SHALL snap while it is level or upright on the board, and not at other angles.

#### Scenario: Drag the side of a text that runs upwards
- **WHEN** a text with a width runs upwards and the user drags its upper side on the board 40 pixels up
- **THEN** its lines are 40 longer, and its lower side on the board is where it was

### Requirement: The corners of a polygon at an angle
The handles on the corners and sides of a polygon at an angle SHALL be where these are on the board. A drag, a new corner and a removed one
SHALL work as on an upright polygon: the other corners stay where they are on the board, and the angle stays.

#### Scenario: Move a corner of a polygon at an angle
- **WHEN** a triangle lies at 30° and the user drags one of its corners
- **THEN** that corner is where the pointer is, the other two are where they were, and the angle is 30°

### Requirement: The ends of an arc at an angle
The angles of an arc SHALL count from its own top, before the turn, in the inspector as well. The handles at its start and end SHALL be where
these are on the board, and a dragged one SHALL go to where the pointer is.

#### Scenario: Set the end of an arc at an angle
- **WHEN** an arc lies at 90° and the user drags the handle at its end to straight below its middle
- **THEN** it ends there, the inspector shows 90 as its end, and it lies at 90° as before

### Requirement: Set the ends of an arc by its handles
Dragging the handle at the start or the end of a single selected arc SHALL turn that end about the middle to where the pointer is, in
whole degrees, and with Shift in steps of 15°. The other end and the box SHALL stay as they are. Where both lie on each other, a
drag SHALL take the end. Resizing an arc SHALL keep its angles.

#### Scenario: Turn a gauge up
- **WHEN** an arc from 225° to 0° is selected and the user drags the handle at its end to the right of its middle
- **THEN** it ends at 90°, and its start, its place and its size are as before

#### Scenario: Steps of 15 degrees
- **WHEN** the user drags the end of an arc to about 50° with Shift held
- **THEN** it ends at 45°

#### Scenario: Open a full ring
- **WHEN** a full ring is selected and the user drags the handle on it
- **THEN** its end moves and its start stays

#### Scenario: Give the drag of an arc's end up
- **WHEN** the user drags the end of an arc and presses Escape before the release
- **THEN** the arc is as before and still selected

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

### Requirement: Smooth and sharp corners
Each corner of a polygon SHALL be sharp or smooth. The outline SHALL run through a smooth corner as a curved connector runs through its
control points, and a side between two sharp corners SHALL be straight. Alt+click on a corner's handle SHALL switch that corner and leave
everything else as it is; two of them in quick succession SHALL switch it back and remove nothing. A press with Alt that becomes a drag
SHALL move the corner and switch nothing.

#### Scenario: Make a corner smooth
- **WHEN** a triangle is selected and the user holds Alt and clicks its top corner
- **THEN** the outline curves through that corner, the lower side is straight, and the corners are where they were

#### Scenario: Make a corner sharp again
- **WHEN** the top corner of a triangle is smooth and the user double-clicks it with Alt held, and then clicks it once with Alt held
- **THEN** it is still smooth after the double-click and sharp after the click, and the triangle has three corners

#### Scenario: Drag a corner with Alt
- **WHEN** a triangle is selected and the user holds Alt and drags a corner
- **THEN** the corner is at the new place and still sharp

#### Scenario: Switch a corner at an angle
- **WHEN** a triangle lies at 90° and the user holds Alt and clicks one of its corners
- **THEN** that corner is smooth, and all corners and the angle are as before

### Requirement: Corners added and removed beside smooth ones
A corner added on a curved side SHALL be smooth, and one added on a straight side sharp. Adding, removing and moving a corner SHALL leave the
others sharp or smooth as they were.

#### Scenario: Add a corner to a curve
- **WHEN** the user drags the handle in the middle of a side that curves
- **THEN** the new corner is smooth, and the others are as they were

#### Scenario: Remove a corner before a smooth one
- **WHEN** the third of four corners is smooth and the user double-clicks the first
- **THEN** of the three corners left the second is smooth

### Requirement: Handles on a curved side
The handle in the middle of a curved side SHALL be on the curve. Where a handle on the outline, the rotate handle, a connect dot or
a handle of the frame are all in reach of the pointer, a press SHALL take the nearest.

#### Scenario: The handle on a curve
- **WHEN** a square whose corners are all smooth is selected
- **THEN** the handle of its right side is on the curve, further out than the corners

#### Scenario: A curve at the rotate handle
- **WHEN** the upper side of a polygon curves out to just beside the rotate handle, and the user drags the rotate handle from its middle
- **THEN** the polygon is rotated and has no new corner

### Requirement: The box of a curved polygon
The box of a polygon SHALL be the one around its corners, also where a curve runs out of it. Its position and size, resizing, snapping and
aligning SHALL go by that box. Clicks SHALL go by the curved outline, and a selection box and a lasso SHALL have to go around all of it.

#### Scenario: Draw a box around a curve
- **WHEN** a curve runs out of the box of a polygon, and the user drags a selection box around its corners alone, and then one around all of it
- **THEN** the first selects nothing, and the second selects the polygon



### Requirement: Set a gradient by its handles
A single selected shape with a gradient SHALL show the gradient's line with a handle at each end, in the colour that is there. Dragging an end of a
linear gradient SHALL set its direction and length, dragging the outer end of a radial one its reach, and dragging the centre SHALL move the whole
gradient. On a shape at an angle all of this SHALL go by the shape's own sides.

#### Scenario: Drag the end of the line
- **WHEN** the user drags the lower end of a gradient from top to bottom to the right edge
- **THEN** the gradient runs from the top to that place

#### Scenario: Move the centre
- **WHEN** the user drags the centre of a radial gradient
- **THEN** the gradient reaches as far as before around the new centre

#### Scenario: Drag on a turned shape
- **WHEN** a shape at 90° with a gradient is selected and the user drags an end
- **THEN** that end of the gradient is where the pointer is

#### Scenario: Give the drag of a gradient up
- **WHEN** the user presses Escape during such a drag
- **THEN** the gradient is as before, and the shape stays selected

### Requirement: Where the end of a gradient goes
The dragged end of a gradient SHALL snap to the edges and the middles of the shape, with Ctrl to nothing. With Shift the line SHALL keep to
steps of 15°.

#### Scenario: Steps of 15 degrees for a gradient
- **WHEN** the user drags an end with Shift held
- **THEN** the line keeps to steps of 15°, and the hint bar names Shift

#### Scenario: Without snapping
- **WHEN** the user drags an end close to an edge with Ctrl held
- **THEN** it stays at the pointer

### Requirement: Where a gradient's handles sit
Where another handle or a connect dot is, the gradient's handle SHALL show beside it on the line, and a press on the other handle SHALL be for that
one. A locked shape, and one smaller than 24 screen pixels in one direction or than 48 in the other, SHALL NOT show the handles.

#### Scenario: Room for the other handles
- **WHEN** a triangle with a gradient from top to bottom is selected and the user drags its upper corner
- **THEN** the corner moves and the gradient stays, and a drag of the handle a little below sets the gradient
