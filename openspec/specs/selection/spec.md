# selection Specification

## Purpose

Choosing objects on the board so that they can be moved, resized, restyled, copied or
removed: one at a time with a click, or many at once with a box or a lasso.

## Requirements

### Requirement: Click to select
With the Select tool, a click on an object SHALL make it the only selected object. An object is
under the pointer as for the eraser: within 6 screen pixels of its drawn line, or inside a filled
shape, text, note, Mermaid diagram or image. Where objects overlap, the one drawn last SHALL be
chosen. A click where there is no object SHALL clear the selection. How groups and locked objects are
picked is in "A group is picked as one" and "Picking locked objects" (`arranging`).

#### Scenario: Select a rectangle
- **WHEN** the Select tool is active and the user clicks on the outline of a rectangle
- **THEN** the rectangle is selected

#### Scenario: Click on empty space
- **WHEN** objects are selected and the user clicks where there is no object
- **THEN** nothing is selected

#### Scenario: Select a diagram
- **WHEN** the Select tool is active and the user clicks inside a Mermaid diagram, away from its lines
- **THEN** the diagram is selected

#### Scenario: Select an image
- **WHEN** the Select tool is active and the user clicks in the middle of an image
- **THEN** the image is selected

#### Scenario: Select a filled shape
- **WHEN** the Select tool is active and the user clicks in the middle of a cloud with a light grey fill
- **THEN** the cloud is selected

#### Scenario: Inside an outlined shape
- **WHEN** the Select tool is active and the user clicks in the middle of a large rectangle without a fill, with nothing under it
- **THEN** nothing is selected

### Requirement: Shift adds and removes
With Shift held, a click on an object SHALL add it to the selection, or take it out if it is
already selected; a box or lasso SHALL add what it encloses to the selection.

#### Scenario: Two objects
- **WHEN** the user clicks a stroke, then holds Shift and clicks a note
- **THEN** both the stroke and the note are selected

#### Scenario: Take one out
- **WHEN** a stroke and a note are selected and the user Shift-clicks the note
- **THEN** only the stroke is selected

### Requirement: Select with a box
With the Select tool, a drag that starts where there is no object SHALL show a box from the
start point to the pointer, and on release select every object that lies entirely inside it, but
for what frames hide (see "Behind a frame" in `frames`).

#### Scenario: Box around two shapes
- **WHEN** the user drags a box around two rectangles and through the middle of a third
- **THEN** the two rectangles are selected and the third is not

### Requirement: Select with a lasso
With the Lasso tool, a drag SHALL draw a loop along the pointer's path, and on release select
every object that lies entirely inside the loop closed from its end back to its start, but for what
frames hide (see "Behind a frame" in `frames`). With the
Select tool, holding Alt SHALL make a drag on an empty spot a lasso, for as long as Alt is held
when the drag starts.

#### Scenario: Lasso around a stroke
- **WHEN** the Lasso tool is active and the user draws a loop that encloses one stroke and crosses another
- **THEN** the enclosed stroke is selected and the crossed one is not

#### Scenario: Alt with Select
- **WHEN** the Select tool is active and the user holds Alt and drags a loop around a note
- **THEN** a lasso is drawn instead of a box, and the note is selected

### Requirement: Select all and clear
Ctrl+A (Command+A on macOS) SHALL make the Select tool active and select every object on the
board that is not locked. Escape SHALL clear the selection, or go back from inside a group to the
whole group (see `arranging`), in its place in "The order in which things end" (`giving-up`). Switching to a tool other than Select or Lasso SHALL
clear the selection.

#### Scenario: Select all
- **WHEN** the pen is active and the user presses Ctrl+A
- **THEN** the Select tool is active and every object is selected

#### Scenario: Back to drawing
- **WHEN** objects are selected and the user presses `P`
- **THEN** nothing is selected and the pen is active

### Requirement: The selection shows
Each selected object SHALL show a thin frame around it, and the selection as a whole a frame
with a handle at each corner. A single selected line or arrow SHALL show a handle at each end
instead of the frame, a handle on each of its control points that looks unlike the ends, and a
smaller handle in the middle of each segment (see "Shape a connector with control points" and
"Shape an elbow by its segments" in `move-and-resize`).

#### Scenario: One rectangle selected
- **WHEN** a rectangle is selected
- **THEN** a frame with four corner handles is shown around it

#### Scenario: One arrow selected
- **WHEN** an arrow without control points is selected on its own
- **THEN** a handle is shown on each of its two ends, and a segment handle halfway between them

#### Scenario: An arrow with a control point selected
- **WHEN** an arrow with one control point is selected on its own
- **THEN** a handle is shown on each end, a handle unlike them on the control point, and a segment handle halfway along each of its two segments

#### Scenario: An elbow selected
- **WHEN** an elbow with three segments is selected on its own
- **THEN** a handle is shown on each end and one in the middle of each of its three segments

### Requirement: Delete the selection
Delete and Backspace SHALL remove the selected objects from the board.

#### Scenario: Delete two objects
- **WHEN** a stroke and a note are selected and the user presses Delete
- **THEN** both are gone from the board

### Requirement: Double-click to write
With the Select tool, a double-click SHALL open a text or a note for writing; the text of a shape, also inside one without a fill (see `shape-text`); a text of a
connector (see `connector-text`); a Mermaid diagram's source editor, or a mind map's editor (see
`mindmap-editor`); the cropping of an image; and a frame's name on its title or edge (see `frames`). An object in a group SHALL first
be picked in it (see "Inside a group" in `arranging`). The tool SHALL stay Select.

#### Scenario: Edit a note from Select
- **WHEN** the Select tool is active and the user double-clicks a note
- **THEN** the note opens for writing, and after Escape the Select tool is still active

#### Scenario: Edit a diagram from Select
- **WHEN** the Select tool is active and the user double-clicks a Mermaid diagram
- **THEN** the source editor opens with the diagram's source, and the diagram is selected

#### Scenario: Write in an outlined rectangle
- **WHEN** the Select tool is active and the user double-clicks in the middle of a rectangle without a fill
- **THEN** the rectangle opens for writing

#### Scenario: Edit a mind map from Select
- **WHEN** the Select tool is active and the user double-clicks the node "Food" of a mind map
- **THEN** the mind map editor opens on the board with "Food" selected, and no source editor opens

### Requirement: Selection through undo
After undo or redo, the selection SHALL hold those of its objects that are still on the board.

#### Scenario: Undo a move
- **WHEN** the user moves a selected rectangle and undoes
- **THEN** the rectangle is back in its old place and still selected

### Requirement: Enter to write
With the Select tool, Enter while exactly one object is selected SHALL open what a double-click on it opens: a note, text or
shape, the text on a connector's line, a frame's name if the board draws it, a Mermaid diagram's source editor, a mind
map's editor with the root selected, or the cropping of an image. The tool SHALL stay Select. With a locked object, a
stroke or several objects selected, Enter SHALL do nothing.

#### Scenario: Enter on a note
- **WHEN** a note with the text "API" is selected with the Select tool, the user presses Enter and types "s"
- **THEN** the note's text is "APIs", and after Escape the Select tool is still active

#### Scenario: Enter on a text
- **WHEN** a text is selected with the Select tool and the user presses Enter
- **THEN** the text is open for writing

#### Scenario: Enter on two notes
- **WHEN** two notes are selected and the user presses Enter
- **THEN** neither opens for writing

#### Scenario: Enter on an arrow
- **WHEN** an arrow is selected with the Select tool, the user presses Enter and types "reads"
- **THEN** "reads" is the text on the arrow's line

#### Scenario: Enter on a diagram
- **WHEN** a flowchart is selected and the user presses Enter
- **THEN** its source editor opens with the source unchanged

#### Scenario: Enter on a mind map
- **WHEN** a mind map is selected and the user presses Enter
- **THEN** the mind map editor opens on the board with the root selected, and the map has no new node

#### Scenario: Enter on an image
- **WHEN** an image is selected and the user presses Enter
- **THEN** cropping is open

#### Scenario: Enter on a locked object
- **WHEN** a locked image or a locked diagram is selected and the user presses Enter
- **THEN** nothing opens

### Requirement: How groups and locked objects show
When several objects or groups are selected, a group SHALL show one frame around it in place of a
frame around each of its objects. A locked selection SHALL show its frame without handles.

#### Scenario: One group selected
- **WHEN** a group of two notes is selected
- **THEN** one frame with four corner handles is shown around both

#### Scenario: A locked note selected
- **WHEN** a locked note is selected
- **THEN** a frame without handles is shown around it

### Requirement: Select connected
Select connected SHALL add to the selection every object that connectors link to it, directly or through other
objects, whichever way their heads point, and the connectors themselves, and make the Select tool
active. Only an end that sticks to an object links it. The board SHALL NOT change. The command has no
key; it is in the quick bar's More menu and in the inspector (see `quick-bar` and `inspector`).

#### Scenario: A whole diagram
- **WHEN** arrows go from a rectangle to a second and from a third to the second, another rectangle lies between them unconnected, and the user selects the first and chooses Select connected
- **THEN** the three rectangles and both arrows are selected, and the one between them is not

#### Scenario: Two diagrams
- **WHEN** one rectangle of each of two diagrams is selected and the user chooses Select connected
- **THEN** both diagrams are selected

### Requirement: Where Select connected ends
A group SHALL count as one object, also when only a part of it was selected. Locked objects SHALL stay
out, and the search SHALL NOT go on past them. A frame that a connector sticks to SHALL be selected, and
the search SHALL go on through the other connectors that stick to it, but not through what is in it.

#### Scenario: A group in the diagram
- **WHEN** an arrow goes from a rectangle to one of two grouped notes, another from the second note to an ellipse, and the user selects the rectangle and chooses Select connected
- **THEN** all four objects and both arrows are selected

#### Scenario: A locked object in between
- **WHEN** arrows go from a rectangle to a locked one and from there to a third, and the user selects the first and chooses Select connected
- **THEN** the first rectangle and its arrow are selected, and nothing else is

#### Scenario: An arrow to a frame
- **WHEN** an arrow goes from a rectangle to a frame that holds a note, and the user selects the rectangle and chooses Select connected
- **THEN** the rectangle, the arrow and the frame are selected, and the note is not

### Requirement: The sides of a selected text show
A single selected text SHALL also show a handle in the middle of the left and right side of its frame, unless the
frame is too low on the screen to tell them from those at the corners.

#### Scenario: One text selected
- **WHEN** a text is selected on its own, and then together with a rectangle
- **THEN** its frame has handles at the four corners and at both sides, and the frame around both objects only at the corners

### Requirement: How a polygon shows
A single selected polygon SHALL show, besides its frame, a handle on each of its corners and a smaller one in the middle
of each side, which look like those of a connector's control points and segments, but for a smooth corner (see "What a corner's handle says" and "Shape a polygon by its corners" in
`move-and-resize`). With other objects in the selection it SHALL show only the frames.

#### Scenario: A polygon selected
- **WHEN** a polygon that is a rectangle is selected on its own
- **THEN** a handle is on each of its corners and in the middle of each side, and the four handles of the frame are clear of them

### Requirement: What is selected after writing
After Escape ends writing, naming, cropping or the editor of a mind map or diagram, the object it was about SHALL be the only one
selected, whatever its kind and however it was opened, if it is still on the board. A press on the board that ends one of them SHALL do what it does at any
other time: on the empty board nothing SHALL be selected afterwards, and on another object that one. For a text or note tool that the
user keeps, see "Tool selection lock" in `tool-selection`.

#### Scenario: Escape, then Delete
- **WHEN** the user opens a note, text, shape, connector or frame's name with a double-click or Enter, presses Escape and then Delete
- **THEN** the object was selected after Escape and is gone from the board

#### Scenario: Escape after a mind map or cropping
- **WHEN** the user edits a mind map or crops an image, presses Escape and then Delete
- **THEN** the map or the image is gone from the board

#### Scenario: A press on the empty board
- **WHEN** the user opens a note, text, shape, connector or frame's name and presses on the empty board
- **THEN** writing ends and nothing is selected

#### Scenario: A press on another object
- **WHEN** the user opens a note, text, shape, connector or frame's name and clicks a rectangle beside it
- **THEN** writing ends and only the rectangle is selected

#### Scenario: An emptied text
- **WHEN** the user opens a text with Select, deletes all of it and presses Escape
- **THEN** the text is gone and nothing is selected

### Requirement: Enter acts once
An Enter that the board takes SHALL act once, however long the key is held: it SHALL NOT act in what it opened, nor open again what
it ended. On a focused button Enter SHALL press the button and open nothing.

#### Scenario: Hold Enter
- **WHEN** a note with the text "API" is selected and the user keeps Enter down
- **THEN** the note is open for writing, and its text is still "API"

#### Scenario: Hold Enter on an image
- **WHEN** an image is selected and the user keeps Enter down, releases it and presses it again
- **THEN** cropping opened and stayed open while the key was held, and the second press ended it

### Requirement: Click on a shape without an outline
A shape without an outline SHALL be under the pointer inside its form when it has a fill, and else at the box around its
text. A double-click inside it SHALL open it for writing with or without a fill.

#### Scenario: A shape without fill and outline
- **WHEN** the user clicks inside a large rectangle without fill and outline, first at its edge and then on its text
- **THEN** nothing is selected at first, and then the rectangle

#### Scenario: A filled shape without an outline
- **WHEN** the user clicks inside a filled rectangle without an outline, away from its text
- **THEN** the rectangle is selected

#### Scenario: Write in a shape without fill and outline
- **WHEN** the user double-clicks inside a rectangle without fill and outline, away from its text
- **THEN** the rectangle opens for writing

### Requirement: The selection at an angle
A single object at an angle that is no multiple of 90° SHALL show a frame that lies at the same angle, with a handle at each corner and
the rotate handle (see "Rotate by the handle" in `move-and-resize`). A click SHALL select an object at an angle only on the object itself, not on the empty
corners of the upright box around it. A shape without fill and outline SHALL be hit at the turned box of its words. The box and the lasso SHALL select it by that upright box.

#### Scenario: A corner beside a rotated image
- **WHEN** an image lies at 45° and the user clicks inside the upright box around it but beside the image
- **THEN** nothing is selected, and a click on the image selects it

#### Scenario: Lasso around a rotated image
- **WHEN** the user draws a lasso around the upright box of an image at 45°
- **THEN** the image is selected

#### Scenario: Erase a rotated image
- **WHEN** the user clicks with the eraser beside an image at 45°, inside the upright box around it, and then on the image
- **THEN** only the second click removes it

#### Scenario: Click the words of a turned shape without an outline
- **WHEN** a shape with None as its outline, no fill and a short text lies at 90°, and the user clicks where its words are on the board
- **THEN** it is selected, and a click where they would be if it were upright selects nothing

### Requirement: How an arc shows
A single selected arc SHALL show, besides its frame, a handle at its start and one at its end, unless it is smaller than 24
screen pixels in a direction. Its frame SHALL be as far out as that of a polygon.

#### Scenario: An arc selected
- **WHEN** an arc is selected on its own
- **THEN** a handle is at each of its ends, clear of those of the frame, and with a second object selected there is none

### Requirement: Hits on an arc
A click and the eraser SHALL hit an arc at what is drawn of it: without a fill its line, with one its area, not the hole or
the part of the ellipse that is left out. A double-click anywhere inside the ellipse of a selected arc SHALL open its text. Selecting by a box SHALL go by the whole ellipse.

#### Scenario: Click beside the pie piece
- **WHEN** the user clicks inside the ellipse of a pie piece, in the part that is left out, and then on the piece
- **THEN** the first click selects nothing and the second selects it

#### Scenario: Click into a ring
- **WHEN** the user clicks into the hole of a filled ring that lies on a rectangle
- **THEN** the rectangle is selected

### Requirement: What a corner's handle says
The handle of a sharp corner SHALL be a diamond, and that of a smooth one a circle of the same size. With the pointer resting on it a tooltip
SHALL say which of the two the corner is, that Alt+click switches it, and, while it can be removed, that a double-click does so.

#### Scenario: Rest on a corner
- **WHEN** the pointer rests on a corner of a selected polygon with four corners, and the user then clicks it with Alt held and rests there again
- **THEN** the tooltip says "Sharp corner" and names Alt+click and the double-click, and afterwards it says "Smooth corner"
