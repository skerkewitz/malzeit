# quick-bar Specification

## Purpose

A small bar at the selection with what is changed most often, so that colour, width and delete
are at the object instead of across the screen, and panels that can be moved and pinned so that
they never cover what is being edited.

## Requirements

### Requirement: The quick bar at the selection
While objects are selected with the Select or Lasso tool, a quick bar SHALL show just above the
selection, below it when there is no room above, and always inside the board's area, and far
enough away to leave the connect dots around a shape or note free (see `connect-from-dots`). It SHALL
follow the selection when the selection or the view moves. It SHALL be hidden while the user
drags, draws, pans or writes a text or note, and
while the menu at an arrow's end is open.

#### Scenario: Select a rectangle
- **WHEN** the user selects a rectangle in the middle of the board
- **THEN** the quick bar shows just above the rectangle

#### Scenario: No room above
- **WHEN** the user selects a rectangle at the top edge of the board
- **THEN** the quick bar shows below the rectangle

#### Scenario: Hidden while moving
- **WHEN** the user drags the selected rectangle
- **THEN** the quick bar is hidden during the drag and shows above the rectangle's new place after it

#### Scenario: Clear of the connect dots
- **WHEN** the user selects a rectangle in the middle of the board
- **THEN** the quick bar is above the rectangle's top connect dot and does not cover it

### Requirement: What the quick bar holds
The quick bar SHALL hold what "Style in the quick bar" says; the note colours for notes alone; Details and Crop (Reset while
cropping) for one image; Edit
source for one Mermaid diagram; and Delete and More always. Width, Text size and Font SHALL be buttons
that open their controls (see `drawing-style`). What they share SHALL look
selected.

#### Scenario: Shapes and a text
- **WHEN** a red rectangle and a red text are selected
- **THEN** the quick bar shows the line colour red, the width, Align, Delete and More

#### Scenario: A rectangle and an image
- **WHEN** a red rectangle and an image are selected
- **THEN** the quick bar shows the line colour red, the width, Align, Delete and More

#### Scenario: A note and a rectangle
- **WHEN** a note and a rectangle are selected
- **THEN** the quick bar shows only Align, Delete and More

#### Scenario: An image
- **WHEN** one image is selected
- **THEN** the quick bar shows Details, Crop, Delete and More

#### Scenario: A text alone
- **WHEN** one red text is selected
- **THEN** the quick bar shows the line colour red, Text size, Font, Delete and More, and no width

#### Scenario: The width from the bar
- **WHEN** a rectangle 3 wide is selected and the user opens Width in its quick bar and clicks the stop 6
- **THEN** the rectangle is 6 wide, and the control stays open until Escape

### Requirement: Changes from the quick bar
A colour or width picked in the quick bar SHALL change the selected objects as described in
"Style applies to the selection" (`drawing-style`) and SHALL become the style for new objects.
Delete SHALL remove the objects as the Delete key does. Edit source SHALL open the source editor
(see `mermaid-diagrams`).

#### Scenario: Recolour from the quick bar
- **WHEN** a black rectangle is selected and the user picks blue from Line colour in its quick bar
- **THEN** the rectangle is blue, the menu is closed, and the next object drawn is blue

#### Scenario: Delete from the quick bar
- **WHEN** a rectangle is selected and the user clicks Delete in its quick bar, then presses Ctrl+Z
- **THEN** the rectangle is gone, then back

### Requirement: Details popover
Details SHALL open a popover with the image's details as the inspector shows them (see "Image
details" in `inspector`), with its name and description fields. The popover SHALL open beside
the selection, not over it: to the right when there is room, else to the left, else below.

#### Scenario: Open the details
- **WHEN** an image in the middle of the board is selected and the user clicks Details
- **THEN** a popover with the image's size, format and name field opens to the right of the image, and the image is not covered

#### Scenario: Name in the popover
- **WHEN** the Details popover is open and the user types "Login error", presses Backspace and then Delete
- **THEN** the image's name is "Login erro", and the image is still on the board

### Requirement: Move the quick bar and its popovers
The quick bar and each popover SHALL have a grip at its left end. Dragging the grip SHALL move
the panel. An unpinned quick bar that was moved SHALL stay where it was dropped until the
selection changes, and then follow the selection again. A moved or pinned panel SHALL show a
thin dashed line to the objects it belongs to, which follows the objects when they move.

#### Scenario: Move the bar away
- **WHEN** a rectangle is selected and the user drags the quick bar's grip 200 pixels to the right
- **THEN** the bar stays there, with a dashed line to the rectangle

#### Scenario: Back to following
- **WHEN** the user has moved the quick bar of a rectangle and then selects an ellipse
- **THEN** the quick bar shows just above the ellipse

### Requirement: Pin a panel to its objects
The quick bar and each popover SHALL have a pin button at its right end that shows whether the
panel is pinned. A pinned panel SHALL stay open where it is and stay tied to the objects it was
opened for: it SHALL show and change those objects whatever is selected afterwards. A style picked in
a pinned bar SHALL become the style for new objects as one from an unpinned bar does. Selecting
other objects SHALL give them their own quick bar beside the pinned one.

#### Scenario: Pinned details stay with the image
- **WHEN** the user pins the Details popover of an image and then selects a rectangle
- **THEN** the popover still shows the image's details and stays where it was, and the rectangle has its own quick bar

#### Scenario: Change through a pinned bar
- **WHEN** the user pins the quick bar of a rectangle, selects an ellipse, and picks red in the pinned bar
- **THEN** the rectangle turns red, the ellipse keeps its colour, and the next object drawn is red

### Requirement: When a pinned panel goes away
A pinned panel SHALL go away when the user unpins it, when the user picks a tool other than
Select or Lasso, or when its objects are no longer on the board, whoever removed them, also
through undo or another person in a room. Unpinning a quick bar SHALL also close the popovers
opened from it. Pins and places SHALL last for the page visit only.

#### Scenario: Unpin the bar
- **WHEN** a quick bar and the Details popover opened from it are pinned and the user unpins the bar
- **THEN** both go away

#### Scenario: Another tool
- **WHEN** a Details popover is pinned and the user presses `P`
- **THEN** the popover goes away and the pen is active

#### Scenario: The object is deleted
- **WHEN** the Details popover of an image is pinned and someone else in the room deletes the image
- **THEN** the popover goes away

### Requirement: Shapes in the quick bar
When the selection holds only shapes, the quick bar SHALL also hold the shape kind and the fill,
each as a button that shows the selected shapes' common value. The kind SHALL open the choices in a
small menu below the button, which closes after a pick (see "Choose the shape" in `shape-tools`),
the fill the palette (see "The palette" in `drawing-style`). A choice SHALL change the selected
shapes and become the style for new shapes.

#### Scenario: Two shapes
- **WHEN** a rectangle and a diamond with a light blue fill are selected
- **THEN** the quick bar shows the kind with no kind selected, the fill light blue, the line colour, the widths, Align and Delete

#### Scenario: Fill from the quick bar
- **WHEN** a rectangle without a fill is selected and the user picks light green from the quick bar's fill
- **THEN** the rectangle is filled light green, and the next shape drawn is too

#### Scenario: A shape and a stroke
- **WHEN** a rectangle and a stroke are selected
- **THEN** the quick bar shows the line colour, the widths, Align and Delete, and no kind or fill

### Requirement: Connectors in the quick bar
When the selection holds only connectors, the quick bar SHALL also hold the start head, the
route and the end head, each as a button that shows the connectors' common value and opens the
choices in a small menu below the button, which closes after a pick (see "Connector style" in
`drawing-style`). The line style SHALL be only in the inspector.

#### Scenario: Two arrows
- **WHEN** a straight arrow and a curved arrow are selected
- **THEN** the quick bar shows the start head none, the route with none selected, the end head an open arrow, the line colour, the widths, Word, and Delete

#### Scenario: End head from the quick bar
- **WHEN** a line is selected and the user picks the filled triangle from the quick bar's end head
- **THEN** the line ends in a filled triangle

#### Scenario: A connector and a rectangle
- **WHEN** an arrow and a rectangle are selected
- **THEN** the quick bar shows the line colour, the widths and Delete, and no heads or route

### Requirement: Word in the quick bar
When the selection holds only connectors, the quick bar SHALL also hold Word, which opens a menu with the
words of "Words for a new arrow" (`connector-text`), the one the connectors share marked, and for one
connector Own… (Enter), which opens the text on its line. A word SHALL replace the text on the line of
every connector of the bar.

#### Scenario: Change the word of an arrow
- **WHEN** an arrow with the text "reads" is selected and the user picks "writes" from Word in its quick bar
- **THEN** the arrow shows "writes", and Word marks "writes"

#### Scenario: One word for several connectors
- **WHEN** a loose arrow and a line are selected and the user picks "depends on" from Word
- **THEN** both show "depends on", the menu had no Own…, and one Ctrl+Z takes both words away

#### Scenario: Own word from the quick bar
- **WHEN** one arrow is selected and the user picks Own… from Word and types "asks"
- **THEN** the arrow shows "asks"

### Requirement: The More menu
More SHALL open a menu of actions on the bar's objects with their keys (Command for Ctrl on
macOS): Copy (Ctrl+C), Cut (Ctrl+X), Duplicate (Ctrl+D); Edit text (Enter) for one shape, note, text
or connector, and Edit text at start and end for a connector, Edit source for one Mermaid diagram,
Rename for an outer frame; the arranging items; Export… (Ctrl+Shift+E); and Delete (Delete) last. An item
SHALL act on the bar's objects, also a pinned bar's. Escape or a click elsewhere SHALL only close it.

#### Scenario: The items and their keys
- **WHEN** one rectangle is selected and the user opens More in its quick bar
- **THEN** the menu shows Copy Ctrl+C, Cut Ctrl+X, Duplicate Ctrl+D, Copy style Ctrl+Shift+C, Copy link, Edit text Enter, Rotate right Shift+R, Rotate left Shift+L, Scale…, Bring to front PgUp, Bring forward Shift+PgUp, Send backward Shift+PgDn, Send to back PgDn, Lock Ctrl+Shift+L, Convert to Mermaid, Export… Ctrl+Shift+E and Delete Delete, in that order

#### Scenario: Edit source in the menu
- **WHEN** one diagram is selected and the user opens More
- **THEN** the menu shows Edit source and not Edit text

#### Scenario: Copy from the menu
- **WHEN** a note is selected, the user chooses Copy in More and presses Ctrl+V
- **THEN** the board has two notes and the menu is closed

#### Scenario: Cut from the menu
- **WHEN** a note is selected and the user chooses Cut in More
- **THEN** the note is gone, and Ctrl+V brings a copy of it back

#### Scenario: Duplicate from a pinned bar
- **WHEN** the quick bar of a rectangle is pinned, an ellipse is selected, and the user chooses Duplicate in the pinned bar's More
- **THEN** the board has a copy of the rectangle and no copy of the ellipse

#### Scenario: Edit text from the menu
- **WHEN** one rectangle is selected and the user chooses Edit text in More and types "a"
- **THEN** the rectangle's text is "a"

#### Scenario: Export from the menu
- **WHEN** a rectangle is selected and the user chooses Export… in More
- **THEN** the export dialog opens for the selection

#### Scenario: Close the menu
- **WHEN** a rectangle is selected, its More menu is open and the user presses Escape
- **THEN** the menu closes, the rectangle is still selected and on the board

#### Scenario: Edit text for a note
- **WHEN** one note is selected and the user opens More and chooses Edit text and types "s"
- **THEN** the note is open for writing and its text ends in "s"

#### Scenario: The items of a frame
- **WHEN** one frame is selected and the user opens More
- **THEN** the menu shows Rename Enter and Remove frame Ctrl+Shift+G, and neither Edit text nor Group

#### Scenario: Edit the texts of an arrow from the menu
- **WHEN** one arrow is selected, and the user chooses Edit text at start in More and types "1"
- **THEN** the arrow shows "1" at its start, and More also has Edit text Enter and Edit text at end

#### Scenario: The items of an inner frame
- **WHEN** one frame that is in another one is selected and the user opens More
- **THEN** the menu shows Remove frame Ctrl+Shift+G and no Rename

### Requirement: Arranging in the More menu
Between editing and Export…, More SHALL hold Group (Ctrl+G) when the bar's objects without the frames
among them are more than one object or group, Ungroup (Ctrl+Shift+G) when they hold a group, Rotate right (Shift+R) and Rotate left (Shift+L)
when they can be rotated (see "What can be rotated" in `move-and-resize`), Scale…, Bring to front (PgUp), Bring forward
(Shift+PgUp), Send backward (Shift+PgDn), Send to back (PgDn) and Lock (Ctrl+Shift+L). See
`arranging` for what they do.

#### Scenario: Group from the menu
- **WHEN** two notes are selected and the user chooses Group in More, and then opens More again
- **THEN** the menu has Ungroup in place of Group

#### Scenario: Group from the menu with a frame
- **WHEN** a frame and two notes beside it are selected and the user chooses Group in More
- **THEN** the notes are a group, and the notice of Ctrl+G shows (see "Frames are not grouped" in `arranging`)

#### Scenario: Arrange from a pinned bar
- **WHEN** the quick bar of a rectangle is pinned, an ellipse drawn later is selected, and the user chooses Bring to front in the pinned bar's More
- **THEN** the rectangle is above the ellipse, and the ellipse is still selected

#### Scenario: Rotate from the menu
- **WHEN** an image is selected and the user chooses Rotate right in More, and then Rotate left
- **THEN** the image is turned by 90° to the right, and then as before

### Requirement: The quick bar of locked objects
For locked objects the quick bar SHALL hold only Unlock and More, and More only Copy, Duplicate,
Copy style where they have one, Copy link for one object, Unlock (Ctrl+Shift+L), Convert to Mermaid where there is something to convert, and Export….

#### Scenario: Locked objects in the menu
- **WHEN** a locked rectangle is selected and the user opens More
- **THEN** the menu shows Copy, Duplicate, Copy style, Copy link, Unlock, Convert to Mermaid and Export…, and choosing Unlock unlocks the rectangle

### Requirement: Align in the quick bar
When at least two of the bar's objects or groups can be aligned (see `layout`), the bar SHALL hold
Align before Delete. It SHALL open a menu with the six ways to align, and from three objects on the
two to distribute, each with its key, and act on the bar's objects also when the bar is pinned. At the
end the menu SHALL hold the switch Keep first in place, which leaves it open.

#### Scenario: Align from the quick bar
- **WHEN** two notes at different heights are selected and the user chooses Align top in the bar's Align menu
- **THEN** their tops are level, and the menu offered no Distribute

### Requirement: Grids in the quick bar
When the selection is one frame, the quick bar SHALL hold Fill, Grids, Delete and More.

#### Scenario: A frame
- **WHEN** one frame is selected
- **THEN** the quick bar shows Fill, Grids, Delete and More

### Requirement: Grids popover
Grids SHALL open a popover with the frame's list of grids (see `frames`): for each grid its kind,
a button to hide or show it, its colour and opacity, a button to remove it, and the values of its
kind; below the list, Add grid. The popover SHALL open beside the selection as Details does, and
can be moved and pinned as every popover can.

#### Scenario: Open the grids
- **WHEN** a frame in the middle of the board with one grid of squares is selected and the user clicks Grids
- **THEN** a popover opens to the right of the frame with one grid, of squares, its size, colour and opacity, and Add grid

#### Scenario: The values of columns
- **WHEN** the Grids popover of a frame is open and the user adds a grid
- **THEN** the new grid shows Columns, its count 12, Stretch, its gutter 20 and its margin 20, and no width or offset

#### Scenario: Columns on the left
- **WHEN** the user sets a grid of columns in the Grids popover to Left
- **THEN** the grid shows its count, gutter, width and offset, and no margin

### Requirement: The line colour in the quick bar
The quick bar's line colour SHALL be one button that shows the colour the objects share as a
ring, a neutral ring when they differ, and names the colour in its tooltip, or its hex value when the
palette does not have it. It SHALL follow directly after the fill, which shows a filled swatch. The
note colours SHALL stay side by side, a button each, with the button for all others after them.

#### Scenario: Fill and line colour alike
- **WHEN** a rectangle drawn in blue with a light blue fill is selected
- **THEN** the fill button shows a filled light blue square and the line colour button a blue ring with no fill inside

#### Scenario: Note colours in the bar
- **WHEN** one note is selected
- **THEN** the quick bar shows the six note colours side by side, More colours, Delete and More, and no Line colour button

### Requirement: The line colour menu
The line colour button SHALL open the palette (see "The palette" in `drawing-style`) below it, or above
it when there is no room below, with the shared colour marked. It SHALL close after a pick, on Escape
and on a press outside.

#### Scenario: The line colour menu
- **WHEN** a red rectangle and a blue stroke are selected and the user opens Line colour in their quick bar
- **THEN** the button's tooltip says Mixed, and the palette shows its three rows with no colour marked

#### Scenario: The menu at the bottom
- **WHEN** a rectangle at the bottom edge of the board is selected and the user opens Line colour in its quick bar
- **THEN** the palette opens above the button and is wholly inside the window

### Requirement: Corners in the quick bar
When the selection holds only rectangles, the quick bar SHALL also hold the corners, a button
that shows the radius the rectangles share and opens a small menu below it, as the shape kind
does (see "Shapes in the quick bar" and "Corner radius" in `shape-tools`). It SHALL offer None,
Small (8), Large (24) and Pill (9999) for all corners, and a pick SHALL change only the selected
rectangles.

#### Scenario: A pill from the quick bar
- **WHEN** a rectangle 200 wide and 60 high is selected and the user picks Pill from the quick bar's corners
- **THEN** its ends are half circles, the corners button shows Pill, and the shape kind shows the rounded box

#### Scenario: Corners and other shapes
- **WHEN** a rectangle and a diamond are selected
- **THEN** the quick bar shows the kind and the fill, and no corners

### Requirement: Mind maps in the quick bar
For one mind map, the quick bar and the More menu SHALL hold Edit mind map before Edit source; it
SHALL open the mind map editor with the root selected.

#### Scenario: Open the mind map editor from the quick bar
- **WHEN** a mind map is selected and the user clicks Edit mind map in its quick bar
- **THEN** the mind map editor opens with the root selected

### Requirement: The quick bar while a mind map is edited
While the mind map editor is open, the quick bar SHALL hold only the shapes a node can have, with the selected node's shape pressed, then Edit
source and Done; Edit source SHALL close the mind map editor and open the source editor, and Done
SHALL close the mind map editor. The bar SHALL stay visible while a node is named and hide while a
node is dragged.

#### Scenario: The bar of the mind map editor
- **WHEN** the mind map editor is open with a circle selected
- **THEN** the bar shows the seven shapes with the circle pressed, Edit source and Done

#### Scenario: From the mind map editor to the source
- **WHEN** the mind map editor is open and the user clicks Edit source in the bar
- **THEN** the mind map editor closes and the source editor opens with the map's source

### Requirement: The menu at an arrow's end
The menu that offers what to add at the end of an arrow (see "Choose what comes at the end" in
`connect-from-dots`) SHALL show beside that end, inside the board's area, and SHALL follow it when the
view moves.

#### Scenario: Menu near the edge
- **WHEN** the user drags an arrow from a connect dot to 10 pixels from the right edge of the board and releases it
- **THEN** the whole menu shows inside the board's area

### Requirement: Styles in the More menu
After Duplicate, More SHALL hold Copy style (Ctrl+Shift+C) when one of the bar's objects has a style, also when
they are locked, and once a style is copied Paste style (Ctrl+Shift+V) and Paste parts of style…
(Ctrl+Shift+Alt+V), unless they are locked. The list of parts SHALL open beside the objects, as an image's details do. See
`copy-style` for what they do.

#### Scenario: Before and after copying
- **WHEN** a rectangle is selected and the user opens More, chooses Copy style and opens More again
- **THEN** the first menu has Copy style and no Paste style, and the second has Copy style, Paste style and Paste parts of style…

#### Scenario: Paste style from a pinned bar
- **WHEN** a style was copied, the quick bar of a rectangle is pinned, an ellipse is selected, and the user chooses Paste style in the pinned bar's More
- **THEN** the rectangle takes the style and the ellipse does not

#### Scenario: No style for an image
- **WHEN** an image is selected and the user opens More
- **THEN** the menu has no Copy style

### Requirement: Convert to shapes in the More menu
For one Mermaid flowchart whose source has no error, the More menu SHALL hold Convert to shapes after Edit
source; it converts the flowchart (see `flowchart-conversion`). For diagrams of other types it SHALL NOT.

#### Scenario: Only a flowchart is converted
- **WHEN** a sequence diagram is selected and the user opens More, and then does the same with a flowchart
- **THEN** only the flowchart's menu has Convert to shapes

### Requirement: Convert to Mermaid in the More menu
Before Export…, More SHALL hold Convert to Mermaid when the bar's objects, with what the frames among them hold,
have a shape or a connector stuck to a note or frame at both ends. It has no key. See `shapes-to-mermaid` for
what it does.

#### Scenario: Something to convert
- **WHEN** the user opens More for a rectangle, and then for a pen stroke
- **THEN** the menu has Convert to Mermaid for the rectangle and not for the pen stroke

### Requirement: Text colour in the quick bar
When the selection holds only shapes and one of them has text, the quick bar SHALL also hold the text colour after
the line colour: a button with a letter over a bar in that colour. It SHALL open the palette with As the outline
first.

#### Scenario: Text colour from the quick bar
- **WHEN** a rectangle with text is selected and the user opens Text colour in its quick bar and picks White
- **THEN** its text is white, the palette is closed, and the button's tooltip says White

#### Scenario: No text, no text colour
- **WHEN** a rectangle without text is selected
- **THEN** neither the quick bar nor the inspector has a text colour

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

### Requirement: Select connected in the More menu
Before the other arranging items, More SHALL hold Select connected, without a key, when it would add
something to the bar's objects. From a pinned bar it SHALL select the bar's objects and what is connected to them, in
place of the selection. See `selection` for what it adds.

#### Scenario: Select connected from the menu
- **WHEN** an arrow goes from one rectangle to another, and the user selects the first and chooses Select connected in More
- **THEN** both rectangles and the arrow are selected, and More no longer has Select connected

#### Scenario: Nothing connected
- **WHEN** the user opens More for a rectangle that no arrow sticks to
- **THEN** the menu has no Select connected

#### Scenario: Select connected from a pinned bar
- **WHEN** the quick bar of a rectangle with an arrow to another is pinned, an ellipse is selected, and the user chooses Select connected in the pinned bar's More
- **THEN** both rectangles and the arrow are selected, and the ellipse is not

### Requirement: Font in the quick bar
Beside Text size the quick bar SHALL have the button Font, with two letters in the font the texts
share. It SHALL open the four fonts, each name in its own font (see `drawing-style`).

#### Scenario: Font in the quick bar
- **WHEN** a text is selected and the user opens Font in the quick bar, points at Handwritten, presses Escape, opens it again and picks Serif
- **THEN** the text keeps its font at Escape, and is in Serif after the pick

### Requirement: The key that opens
In More, Enter SHALL show at Edit mind map, and at Edit source for any other diagram. The tooltips of these two and of Crop on the
bar SHALL show it as well.

#### Scenario: The key of a mind map
- **WHEN** one flowchart is selected and the user opens More, and then does the same with a mind map
- **THEN** the menu shows Edit source Enter for the flowchart, and Edit mind map Enter and Edit source without a key for the mind map

#### Scenario: The key of Crop
- **WHEN** one image is selected and the user rests the pointer on Crop in its quick bar
- **THEN** the tooltip shows Enter

### Requirement: Style in the quick bar
When the selection holds a stroke, connector or shape, the quick bar SHALL hold the line colour and the width. When it
holds a text and none of these, the bar SHALL hold the line colour, the text size and the font. Diagrams, images and
frames in the selection SHALL make no difference to this; with a note in it the bar SHALL hold none of these.

#### Scenario: A text and an image
- **WHEN** a red text and an image are selected
- **THEN** the quick bar shows the line colour red, Text size, Font, Align, Delete and More, and no width

#### Scenario: A frame and a shape
- **WHEN** a frame and a red rectangle beside it are selected
- **THEN** the quick bar shows the line colour red, the width, Align, Delete and More

### Requirement: The quick bar without an outline
While all selected shapes have no outline and nothing else selected takes a line colour, the quick bar SHALL hold neither
the line colour nor the width.

#### Scenario: A shape without an outline
- **WHEN** a filled rectangle without an outline is selected
- **THEN** the quick bar shows the kind, the fill and the corners, and neither the line colour nor the width

### Requirement: The quick bar and the rotate handle
The quick bar SHALL leave the rotate handle (see "Rotate by the handle" in `move-and-resize`) free, as it does the connect dots.

#### Scenario: Clear of the rotate handle
- **WHEN** the user selects an image in the middle of the board
- **THEN** the quick bar is above the image's rotate handle and does not cover it

#### Scenario: Clear of the rotate handle of a shape
- **WHEN** the user selects a rectangle in the middle of the board
- **THEN** the quick bar is above its rotate handle, which is above its upper connect dot

### Requirement: Scale popover
Scale… SHALL open a small popover beside the objects, as Details does, with a field for a percentage that holds 100, selected for typing, and a button Scale that does what
Enter does. What the percentage does is in "Scale by a percentage" in `move-and-resize`.

#### Scenario: Open Scale…
- **WHEN** a rectangle is selected and the user chooses Scale… in More
- **THEN** a popover beside the rectangle shows 100 %, and what the user types replaces the 100

### Requirement: The fill of a gradient in the quick bar
For a shape with a gradient the quick bar's fill SHALL show and set the first colour and leave the rest of the gradient as it is. No fill SHALL take the
gradient away too. The quick bar SHALL NOT offer the kinds of fill.

#### Scenario: Another first colour
- **WHEN** a shape with a gradient is selected and the user picks light green as the fill in the quick bar
- **THEN** the gradient goes from light green to its second colour

#### Scenario: No fill takes the gradient along
- **WHEN** the user then picks No fill
- **THEN** the shape has neither a fill nor a gradient

### Requirement: The line on the width button
The button that opens the width control, in the quick bar and in the tool option bars, SHALL show a line as thick as fits, thicker for a larger width up to a limit. For the
highlighter and for marks alone each of their stops SHALL show another thickness, and the line SHALL stay inside the button at every width.

#### Scenario: The stops of the highlighter on the button
- **WHEN** the highlighter is active and the user goes from its first stop to its last
- **THEN** the line on the button gets thicker with each one and is never higher than the button

### Requirement: Swap heads in the More menu
After the texts among the editing items, More SHALL hold Swap heads, without a key, when the bar's objects are only connectors and at least
one of them has two different heads. See `drawing-style` for what it does.

#### Scenario: Swap heads from the menu
- **WHEN** an arrow is selected and the user chooses Swap heads in More
- **THEN** the arrow has its head at its start and none at its end, and is still selected

#### Scenario: Several connectors swap their heads
- **WHEN** an arrow, a line and a connector from a filled diamond to a filled circle are selected and the user chooses Swap heads in More
- **THEN** the arrow has its head at its start, the line has none, the third goes from a filled circle to a filled diamond, and one Ctrl+Z takes all of it back

#### Scenario: Nothing to swap
- **WHEN** the user opens More for a line, for a connector with an open arrow at both ends, and for an arrow selected with a rectangle
- **THEN** the menu has no Swap heads

#### Scenario: Swap heads from a pinned bar
- **WHEN** the quick bar of an arrow is pinned, another arrow is selected, and the user chooses Swap heads in the pinned bar's More
- **THEN** only the first arrow has its head at its start

### Requirement: Escape with a half-typed number in the quick bar
Escape in the Width or Text size control of the quick bar SHALL close the control and drop a number that is typed there and not taken
yet, so that the board shows the old value again. A press outside SHALL close it and take the number.

#### Scenario: Escape in the text size control
- **WHEN** a text of size 24 is selected, and the user types 48 into the quick bar's text size control and presses Escape
- **THEN** the board showed the text at 48, it is at 24 again, the control is closed, the text is selected and there is no change to undo for it

### Requirement: The fill of frames in the quick bar
When only frames are selected, the quick bar SHALL hold their fill, as for shapes, and nothing of their outline. It SHALL offer No fill only while one of them has an outline.

#### Scenario: Fill a frame from the bar
- **WHEN** a frame is selected and the user picks a colour under Fill in the quick bar
- **THEN** the frame has that fill, and the bar has neither a line colour nor a width

### Requirement: Copy link in the More menu
As the last of the clipboard actions, More SHALL hold Copy link, without a key, when the bar has one object, also a locked one. It SHALL copy
what Copy link in the inspector does (see "Copy a link to an object" in `inspector`).

#### Scenario: Copy link from the menu
- **WHEN** a rectangle with the text "API" is selected and the user chooses Copy link in More
- **THEN** the clipboard holds a link to it with the text "API"

#### Scenario: No link to several objects
- **WHEN** two rectangles are selected and the user opens More
- **THEN** the menu has no Copy link
