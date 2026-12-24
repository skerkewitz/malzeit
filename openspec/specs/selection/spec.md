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
whole group (see `arranging`). Switching to a tool other than Select or Lasso SHALL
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
With the Select tool, a double-click SHALL open a text or a note for writing, as a click with its
tool does; the text of a shape, also inside one without a fill (see `shape-text`); a text of a
connector (see `connector-text`); a Mermaid diagram's source editor, or a mind map's editor (see
`mindmap-editor`); and a frame's name on its title (see `frames`). An object in a group SHALL first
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
With the Select tool, Enter while exactly one note, text, shape, connector or frame is selected SHALL open it, or
the frame's name if the board draws it, for writing, as a double-click on it does, of a connector the text on its line, and the tool SHALL stay Select. With anything else
selected, or several objects, Enter SHALL do nothing.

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
of each side, which look like those of a connector's control points and segments (see "Shape a polygon by its corners" in
`move-and-resize`). With other objects in the selection it SHALL show only the frames.

#### Scenario: A polygon selected
- **WHEN** a polygon that is a rectangle is selected on its own
- **THEN** a handle is on each of its corners and in the middle of each side, and the four handles of the frame are clear of them
