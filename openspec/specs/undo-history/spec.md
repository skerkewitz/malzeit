# undo-history Specification

## Purpose

Taking back the last changes to the board and doing them again, so that no slip of the hand
and no erasing is final.

## Requirements

### Requirement: What counts as one change
Each of these SHALL be one change that can be undone: adding a stroke, shape, text or note;
changing a text; removing a text by emptying it; changing a note's text or colour, from
opening the note to finishing it; one drag of the eraser, with all objects it removed; moving
or resizing the selection, or one end of a line or arrow; deleting or cutting the selection;
one paste; restyling the selection. Ends that follow or stop sticking belong to the change
that moved them.

#### Scenario: Undo an eraser drag
- **WHEN** the user removes three strokes in one eraser drag and then undoes
- **THEN** all three strokes are back

#### Scenario: Undo a note change
- **WHEN** the user opens a yellow note "one", changes it to "two" and blue, finishes, and undoes
- **THEN** the note is yellow and says "one" again

#### Scenario: Undo moving a connected note
- **WHEN** an arrow is stuck to a note, the user moves the note and undoes
- **THEN** the note and the arrow's end are back where they were, in one step

### Requirement: Undo and redo
Ctrl+Z SHALL undo the last change. Ctrl+Y and Ctrl+Shift+Z SHALL redo the last change that was
undone. On macOS the Command key SHALL work in place of Ctrl. The undo and redo buttons (see
"The controls at the bottom left" in `page-layout`) SHALL undo and redo as these keys do, and
SHALL be disabled when there is nothing to undo or redo.

#### Scenario: Undo a rectangle
- **WHEN** the user draws a rectangle and presses Ctrl+Z
- **THEN** the rectangle is gone, and Ctrl+Y brings it back

#### Scenario: Nothing to undo
- **WHEN** the page has just loaded
- **THEN** the undo and redo buttons are disabled

#### Scenario: Undo with the button
- **WHEN** the user draws a rectangle and clicks the undo button
- **THEN** the rectangle is gone and the redo button is enabled

### Requirement: A new change ends redo
After an undo, any new change SHALL clear the changes that could be redone.

#### Scenario: Draw after undo
- **WHEN** the user draws A, undoes it, then draws B
- **THEN** redo does nothing and A does not come back

### Requirement: Undo leaves the view alone
Undo and redo SHALL NOT pan or zoom the view.

#### Scenario: Undo after panning
- **WHEN** the user draws a stroke, pans away and undoes
- **THEN** the view stays where the user panned to

### Requirement: History lasts for the page visit
The history SHALL last until the page is reloaded or closed, until a board is opened from a
file outside a room, or until the user shares a board, joins a room or leaves one.

#### Scenario: Reload
- **WHEN** the user reloads the page
- **THEN** there is nothing to undo

#### Scenario: Open a file
- **WHEN** the user draws a stroke and then opens a file
- **THEN** there is nothing to undo, and the stroke cannot come back with Ctrl+Z

#### Scenario: Join a room
- **WHEN** the user draws a stroke on their own board and then joins a room
- **THEN** there is nothing to undo

### Requirement: Diagram changes in the history
Adding a Mermaid diagram SHALL be one change that can be undone, and so SHALL one editing
session of its source: from the first change in the inspector or the source editor until the
text box is left or the editor is closed, however often the diagram was redrawn in between. When the
diagram itself is changed during the session, such as moved, that change SHALL be a step of its own, and
what was typed before and after it one step each.

#### Scenario: Undo a source edit
- **WHEN** the user opens the source editor on a diagram "A --> B", adds two lines, closes the editor and undoes
- **THEN** the diagram shows "A --> B" again, in one step

#### Scenario: Undo inserting
- **WHEN** the user presses `M`, closes the editor and undoes
- **THEN** the diagram is gone

#### Scenario: Undo a move during an edit
- **WHEN** the user types in the source editor, moves the diagram, types again, closes the editor and undoes three times
- **THEN** the typing after the move, the move and the typing before it are taken back, one with each undo

### Requirement: Undo in a room
In a room, undo and redo SHALL take back and do again only the user's own changes, whoever
made the objects they touched: a colleague's stroke the user erased comes back, a colleague's
note the user moved goes back to where it was before. Changes by others SHALL NOT end what the
user can redo.

#### Scenario: Only my own stroke
- **WHEN** Anna draws a stroke, then Stefan draws a rectangle, and Anna undoes
- **THEN** Anna's stroke is gone on both boards and Stefan's rectangle stays

#### Scenario: Undo erasing a colleague's stroke
- **WHEN** Stefan draws a stroke, Anna erases it and Anna undoes
- **THEN** the stroke is back on both boards

#### Scenario: Others do not end my redo
- **WHEN** Anna draws a stroke and undoes it, Stefan draws a rectangle, and Anna redoes
- **THEN** Anna's stroke is back and the rectangle stays

### Requirement: Undo over others' changes
In a room, undo SHALL put back only the properties and objects the user's change changed, and
redo only what the undo took away, leaving what others have changed since. For an object that
someone else has deleted since, the step SHALL do nothing.

#### Scenario: Undo a move after a colleague's change
- **WHEN** Anna moves Stefan's note to the right, Stefan then makes it blue, and Anna undoes
- **THEN** the note is back where it was before Anna's move and stays blue

#### Scenario: The object is gone
- **WHEN** Anna moves a note, Stefan then erases it, and Anna undoes
- **THEN** the note stays gone and nothing else changes

### Requirement: Undo opening a file in a room
Opening a file in a room SHALL be one change of the user who opened it, and undoing it SHALL
bring back the room's board as it was before, for everyone.

#### Scenario: Undo the replaced board
- **WHEN** Anna opens a file in a room that had a stroke, agrees, and undoes
- **THEN** both boards have the stroke again and none of the file's objects

### Requirement: One change for a shape's text or kind
Writing in a shape, from opening it for writing to finishing it, SHALL be one change, together
with the height a growing shape gains. Changing the kind of the selected shapes SHALL be one
change.

#### Scenario: Undo the text in a shape
- **WHEN** the user writes "API" into a rectangle, finishes and presses Ctrl+Z
- **THEN** the rectangle is empty again and still on the board

#### Scenario: Undo a change of kind
- **WHEN** the user turns a rectangle into a cloud and presses Ctrl+Z
- **THEN** the rectangle is back

### Requirement: Image changes in the history
Adding images by one paste or one drop SHALL be one change that can be undone. Changing an
image's name or description SHALL be one change from the first change in the field until the
field is left.

#### Scenario: Undo a paste
- **WHEN** the user pastes a screenshot and undoes
- **THEN** the image is gone

#### Scenario: Undo a name
- **WHEN** the user types a name for an image, leaves the field and undoes
- **THEN** the image has no name

### Requirement: One change for reshaping a connector
Dragging a connector's segment handle or control point, or reshaping it by
dragging its body, from pressing to releasing, SHALL be one change. Removing a control point
SHALL be one change.

#### Scenario: Undo a bend
- **WHEN** the user drags the segment handle of a straight arrow aside and presses Ctrl+Z
- **THEN** the arrow is straight again

#### Scenario: Undo removing a point
- **WHEN** the user double-clicks the control point of an arrow and presses Ctrl+Z
- **THEN** the arrow runs through the point again

#### Scenario: Undo a slip
- **WHEN** an arrow runs between two rectangles, the user drags its body aside and presses Ctrl+Z
- **THEN** the arrow is straight again and still sticks to both rectangles

#### Scenario: Undo a detour
- **WHEN** the user drags the first segment of an elbow aside, which adds segments, and presses Ctrl+Z
- **THEN** the elbow runs as before

### Requirement: One change for arranging
Each group, ungroup, step or jump in the drawing order, lock and unlock SHALL be one change in the
history. Undoing changes made before a lock SHALL work also on objects that are locked now.

#### Scenario: Undo a group
- **WHEN** the user groups two notes and presses Ctrl+Z
- **THEN** a click on one note selects it alone

#### Scenario: Undo bring to front
- **WHEN** the user brings the first of three overlapping shapes to the front and presses Ctrl+Z
- **THEN** it is below the other two again

#### Scenario: Undo a lock
- **WHEN** the user locks a note and presses Ctrl+Z
- **THEN** the note can be moved

### Requirement: Aligning in the history
Aligning and distributing SHALL each be one change, with the connectors that follow. Switching
snapping to objects SHALL be none; the grid is the board's (see `layout`).

#### Scenario: Undo an alignment
- **WHEN** three rectangles were aligned left and the user presses Ctrl+Z
- **THEN** all three are where they were

### Requirement: Ticks in the history
Ticking or unticking a box SHALL be one change. Undoing or redoing it SHALL change only that box
in the text the object has then, of a connector in the one of its texts the box is in, and SHALL do nothing when the box's line is no longer there.

#### Scenario: Undo a tick
- **WHEN** the user ticks a box and presses Ctrl+Z
- **THEN** the box is empty again, and Ctrl+Y ticks it

#### Scenario: Undo a tick in a shape or a text
- **WHEN** the user ticks a box in a rectangle and one in a text and presses Ctrl+Z twice
- **THEN** first the box in the text and then the one in the rectangle is empty again, and Ctrl+Y twice ticks both

#### Scenario: Undo a tick after a colleague's tick
- **WHEN** Anna ticks "slides", Stefan then ticks "room" in the same note, and Anna undoes
- **THEN** "slides" is empty and "room" stays ticked on both boards

#### Scenario: Undo a tick on an arrow
- **WHEN** the user ticks a box in the text at the start of an arrow and one in the text on its line, and presses Ctrl+Z
- **THEN** the box on the line is empty again, and the one at the start stays ticked

### Requirement: Mind map edits in the history
In the mind map editor, each action SHALL be one change that can be undone: adding a node together
with naming it, renaming, removing, moving, ordering and reshaping a node. In the inspector, each
choice of what the colours tell apart, each colour picked, however often it changed while picking,
and Reset colours SHALL be one change. A new node that is taken back SHALL leave no change. Undo
and redo SHALL work while the mind map editor is open and SHALL NOT close it.

#### Scenario: Undo a new node
- **WHEN** the user adds a sub-node, names it "Train", confirms and undoes
- **THEN** the node is gone in one step and the mind map editor is still open

#### Scenario: A node taken back
- **WHEN** the user moves a rectangle, opens a mind map, presses Tab, presses Escape without typing and undoes
- **THEN** the mind map is unchanged and the rectangle is back in its old place

#### Scenario: Undo a colour
- **WHEN** the user tries several colours for Level 1 in the picker, chooses one and undoes
- **THEN** Level 1 has the colour it had before the picker was opened

### Requirement: One change for a connector's text
Writing one text of a connector, from opening it to closing it, SHALL be one change, and so SHALL
sliding the text along the line, from pressing to releasing. Undoing one SHALL leave the connector's
other texts as they are.

#### Scenario: Undo a connector's text
- **WHEN** the user writes "1" at an arrow's start and "reads" on its line, slides "reads" along the line and presses Ctrl+Z twice
- **THEN** the arrow still shows "1" at its start and has no text on its line

### Requirement: One change for a connected object
Adding an object and the connector to it, by a click on a connect dot or from the menu at an arrow's end (see
`connect-from-dots`), SHALL be one change. The text written in it afterwards SHALL be a change of its own.

#### Scenario: Undo a connected copy
- **WHEN** the user clicks a connect dot of a rectangle, types "Two", presses Escape and then Ctrl+Z twice
- **THEN** the first Ctrl+Z empties the copy, and the second takes away the copy and its connector together

### Requirement: Palette changes in the history
Adding a colour to the palette, giving one another name, taking one out and bringing back malzeit's colours SHALL
each be one change that can be undone. In a room, undo SHALL take back only the user's own changes of the palette
and leave what others changed since.

#### Scenario: Undo a colour taken out
- **WHEN** the user takes Red out of the palette, closes the panel and presses Ctrl+Z
- **THEN** the palette has Red again, and Ctrl+Y takes it out

#### Scenario: Undo beside a colleague's colour
- **WHEN** Anna adds Brand to the palette, Stefan adds Teal after it, and Anna presses Ctrl+Z
- **THEN** both palettes have Teal and no Brand

### Requirement: Say whose changes undo takes back
In a room, the tooltips of the undo and the redo button SHALL say that they act only on what the user changed.

#### Scenario: The tooltip of undo in a room
- **WHEN** the pointer rests on the undo button before the board is shared, and then in the room
- **THEN** the tooltip shows only the name and the key first, and then also that only one's own changes are taken back

### Requirement: One change for a polygon
Drawing a polygon SHALL be one change, whatever the number of its corners. Moving or adding a corner, from pressing to
releasing, SHALL be one change, and so SHALL be removing one, and making one or all of them sharp or smooth, each with the ends of connectors that went along.

#### Scenario: Undo a corner
- **WHEN** the user draws a triangle, adds a corner to it and presses Ctrl+Z twice
- **THEN** it is a triangle again after the first and gone after the second

#### Scenario: Undo a smooth corner
- **WHEN** an arrow ends at a triangle, and the user makes a corner smooth and presses Ctrl+Z
- **THEN** the triangle and the arrow are as they were before

### Requirement: Late arrivals in the history
What is ready late (see `clipboard`) SHALL be a change of its own, also when it comes while the user drags or writes.
Undoing one of the two SHALL leave the other.

#### Scenario: Undo what was written when pasted text arrived
- **WHEN** the user pastes "two words", writes a note while the text arrives, finishes the note and undoes
- **THEN** the note is gone and the text stays, and undoing once more takes the text away

### Requirement: A run of arrow keys is one change
One run of arrow keys (see "A run of arrow keys" in `move-and-resize`) SHALL be one change, with the ends that follow and the frames the objects
went into.

#### Scenario: Undo a run of arrow keys
- **WHEN** the user presses the right arrow key five times and the down arrow key once, and at once Ctrl+Z
- **THEN** the selection is back where it was, and Ctrl+Y moves it there again

### Requirement: One change for the end of an arc
Dragging an end of an arc, from pressing to releasing, SHALL be one change, with the ends of connectors that went along. So SHALL be typing
an angle or a hole.

#### Scenario: Undo an arc's end
- **WHEN** the user drags the end of an arc in several moves and presses Ctrl+Z
- **THEN** the arc has the angles from before the drag

### Requirement: One change for scaling
Scaling a selection, by a drag or by a percentage, SHALL be one change.

#### Scenario: Undo a scaling
- **WHEN** two rectangles are scaled to 200% and the user presses Ctrl+Z once
- **THEN** both have the size, place and line width they had

### Requirement: One change for a gradient
Dragging a handle of a gradient, from pressing to releasing, SHALL be one change. So SHALL be picking a kind of fill, a second colour, the swap of the two, and typing a
number.

#### Scenario: Undo a drag of a gradient
- **WHEN** the user drags the end of a gradient in several moves and presses Ctrl+Z
- **THEN** the gradient is as before the drag

### Requirement: One change for a drop in the hierarchy
A drop in the hierarchy (see `hierarchy`) SHALL be one change, with the new place on the board, the frame, the groups and the drawing order of all that went along.

#### Scenario: Undo a drop in the hierarchy
- **WHEN** the user drags the rows of two notes onto another frame and presses Ctrl+Z
- **THEN** both notes are where they were, in their old frame and at their old place in the drawing order

### Requirement: Description and tags in the history
What is confirmed in the dialog Description and tags SHALL be one change that can be undone. In a room, undo SHALL take back only the
user's own changes of them.

#### Scenario: Undo a description
- **WHEN** the user writes a description, adds two tags, clicks Done and presses Ctrl+Z
- **THEN** the board has no description and no tags, and Ctrl+Y brings all three back

#### Scenario: Undo beside a colleague's tag
- **WHEN** Anna adds the tag "api", Stefan adds "retro" after it, and Anna presses Ctrl+Z
- **THEN** both boards have "retro" and not "api"
