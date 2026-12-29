# inspector Specification

## Purpose

One place to see and change the attributes of what is selected: a panel on the right edge of
the window, next to the board.

## Requirements

### Requirement: Inspector panel
The page SHALL show the inspector as a panel along the right edge of the window, open when
malzeit is first used. The board SHALL take the rest of the window, so that nothing on it is
hidden under the panel; the toolbar, the menu and the controls at the bottom left SHALL stay
over the board (see `page-layout`).

#### Scenario: First visit
- **WHEN** the user opens malzeit for the first time in this browser
- **THEN** the inspector is open on the right, and a stroke drawn up to the panel's edge is fully visible

### Requirement: Collapse and expand
The collapse button SHALL close the inspector; in its place a small bar at the top right of the
board SHALL show the people in the room, Share and a button that opens the inspector again. The
board SHALL grow and shrink with the inspector, and the view SHALL keep the board's content
where it was on the screen. Whether the inspector is collapsed SHALL be kept in the browser for
the next visit.

#### Scenario: Collapse
- **WHEN** the inspector is open and the user clicks its collapse button
- **THEN** the inspector closes, a small bar with Share and the open button shows at the top right, the board reaches to the right edge, and the objects stay where they were on the screen

#### Scenario: Collapsed after a reload
- **WHEN** the user collapses the inspector and reloads the page
- **THEN** the inspector is collapsed

### Requirement: What the inspector shows
When exactly one Mermaid diagram is selected, the inspector SHALL show its source in a text
box, the error line, and a button that opens the source editor. When the selection holds at
least one pen stroke, it SHALL show a "Tidy up" button (see `shape-recognition`), whatever else is selected. With nothing
selected it SHALL show the style for new objects (see "Style in the inspector") and, in a room,
the room (see "The room link in the inspector"); otherwise a short hint of what it shows.

#### Scenario: A diagram selected
- **WHEN** the user selects a Mermaid diagram
- **THEN** the inspector shows its source and an "Open editor" button

#### Scenario: A rectangle selected
- **WHEN** the user selects a rectangle
- **THEN** the inspector has a row for the rectangle's colour and one for its width, and no text box

#### Scenario: Strokes selected
- **WHEN** the user selects two pen strokes and a note
- **THEN** the inspector shows the "Tidy up" button

#### Scenario: Strokes and a diagram selected
- **WHEN** the user selects a pen stroke that looks like a box and a Mermaid diagram, and clicks Tidy up
- **THEN** the stroke becomes a rectangle, and the diagram and its looks in the inspector stay

#### Scenario: Nothing selected
- **WHEN** the user is not in a room, the Select tool is active and nothing is selected
- **THEN** the inspector shows a short hint, and no board name

### Requirement: Image details
When exactly one image is selected, the inspector SHALL show, instead of the hint, the image's
mode as a choice of Fill, Fit and Crop (see `images`), its ID, its size in pixels, its format and
its size in bytes, and fields for its name and description.

#### Scenario: An image selected
- **WHEN** the user selects an image of a screenshot 1920 by 1080 pixels stored as PNG
- **THEN** the inspector shows Fill chosen as its mode, its ID, "1920 × 1080", "PNG", its size in KB, and empty name and description fields

#### Scenario: Typing a name
- **WHEN** an image is selected and the user types "Delete me" into its name field
- **THEN** the name is "Delete me" and the image is still on the board

### Requirement: The room link in the inspector
In a room, with nothing selected, the inspector SHALL show the room's link as the link dialog
shows it (see "The link to send" in `rooms`), and under it the room's short link when there is one
(see "The short link to send" in `rooms`), each link with a button that puts it on the
clipboard, and the New room and Leave buttons (see `rooms`).

#### Scenario: Copy the room link
- **WHEN** the user is in a room and selects nothing
- **THEN** the inspector shows the room's link, and its Copy button puts the link on the clipboard

#### Scenario: The short link in the inspector
- **WHEN** the user is in a room that has a short link and selects nothing
- **THEN** the inspector shows the short link under the room's link, with a Copy button of its own

#### Scenario: Room buttons
- **WHEN** the user is in a room and selects nothing
- **THEN** the inspector shows New room and Leave

### Requirement: The inspector's header
The inspector SHALL have a header in one row with the people in the room (see "The people in
the room" in `rooms`), or "Only you" outside a room, then the Share button (see `rooms`), then
the collapse button. Share SHALL be a quiet button that does not stand out from the rest of the
page.

#### Scenario: Outside a room
- **WHEN** the user is not in a room
- **THEN** the inspector's header shows "Only you", Share and the collapse button

#### Scenario: In a room
- **WHEN** Anna and Stefan are in a room
- **THEN** Stefan's inspector header shows both of them, Share and the collapse button

### Requirement: Style in the inspector
With objects selected that have a style, the rows SHALL be those of the settings they have: colours, widths and line styles, kinds, corners, shadows, fonts and text sizes, alignment and fit. With nothing
selected and a tool active that draws with a style, they SHALL be that tool's settings for new objects, and the heading SHALL say so. What cannot be set for new objects, such as corners and the
layout of a text, SHALL have no row then.

#### Scenario: A rectangle selected
- **WHEN** the user selects a red rectangle and opens Outline, Shape and Stroke one after the other
- **THEN** the popups show red, the rectangle and its width as selected

#### Scenario: The pen active
- **WHEN** nothing is selected and the pen is active
- **THEN** the inspector shows the rows Line and Stroke for new strokes, and Stroke offers no style

#### Scenario: The note tool active
- **WHEN** the note tool is active
- **THEN** the inspector shows the row Paper and no Stroke

#### Scenario: The shape tool active
- **WHEN** nothing is selected and the shape tool is active
- **THEN** Shape, Outline, Stroke and Fill are those of new shapes, Font says "Sans 24", and there is no Layout

#### Scenario: Change the text fit
- **WHEN** a rectangle holding a long sentence is selected and the user picks Overflow in the popup of Layout
- **THEN** the text keeps its size and runs out of the rectangle

#### Scenario: The text tool active
- **WHEN** nothing is selected and the text tool is active
- **THEN** the inspector shows Text and Font with the size 24, and no Stroke

### Requirement: Connectors in the inspector
When connectors are among the selected objects, the inspector SHALL also have
the rows Route, Start and End, whose popups hold the routes, the start heads and the end heads, and the line styles in the popup of Stroke, each with the value the
connectors share looking selected (see "Connector style" in `drawing-style`). With nothing
selected and the connector tool active, it SHALL show them for new connectors, with the size of their texts.

#### Scenario: An arrow selected
- **WHEN** the user selects a straight solid arrow
- **THEN** Start says None, End shows the open arrow, Stroke a solid line and Route Straight, and each popup has that value selected

#### Scenario: The connector tool active
- **WHEN** nothing is selected and the connector tool is active with Line
- **THEN** the inspector shows Line, Stroke, Route, Start and End for new connectors, both heads None, and Font with the size 16

### Requirement: Locked objects in the inspector
While the selection is locked, the inspector SHALL say so and offer Unlock in place of the
selection's style, diagram, image and Tidy up. The position and size SHALL show and take no value.

#### Scenario: Unlock in the inspector
- **WHEN** a locked rectangle is selected and the user clicks Unlock in the inspector
- **THEN** the inspector shows the rectangle's colours again, and it can be moved

#### Scenario: Position and size of a locked object
- **WHEN** a locked rectangle is selected
- **THEN** the inspector shows its X, Y, W and H, which take no value, and no lock for the proportions

### Requirement: Align in the inspector
When at least two selected objects or groups can be aligned (see `layout`), the inspector SHALL show
a button for each way to align and to distribute them, those to distribute disabled below three, and
below them the switch Keep first in place.

#### Scenario: Align in the inspector
- **WHEN** two rectangles are selected and the user presses Align left in the inspector
- **THEN** their left edges are in line, and Distribute horizontally cannot be pressed

### Requirement: Frame details
When exactly one frame is selected, the inspector SHALL show, instead of the hint, its name to
edit, beside it for an outer frame a button that hides its title or shows it again, and its grids, the same list with the same controls as the Grids popover (see `quick-bar`).
A change in either SHALL show in the other at once.

#### Scenario: A frame selected
- **WHEN** the user selects a frame with a grid of columns
- **THEN** the inspector shows the frame's name and one grid, of columns, with its values

#### Scenario: Change in the inspector
- **WHEN** one frame is selected, its Grids popover is open, and the user sets the count of its columns to 6 in the inspector
- **THEN** the frame shows 6 columns, and the popover shows the count 6

#### Scenario: The button for the title
- **WHEN** the user selects an outer frame, and then a frame in it
- **THEN** the inspector has Hide title beside the name of the first, and no such button for the second

### Requirement: Corners in the inspector
For rectangles the popup of Corners SHALL have one number field for the radius of all corners and four
fields around a small picture of the shape, one at each corner. The field SHALL show
"Mixed" when the corners or the selected rectangles differ; a number typed there SHALL set all
four corners. A change SHALL apply to every selected rectangle and leave other objects as they
are (see "Corner radius" in `shape-tools`).

#### Scenario: Radius for two rectangles
- **WHEN** two rectangles and an ellipse are selected and the user types 12 into the corners field
- **THEN** both rectangles have a radius of 12 on all corners, the ellipse is unchanged, and Ctrl+Z makes the corners sharp again

#### Scenario: One corner
- **WHEN** a rectangle with a radius of 12 is selected, the user opens Corners and types 0 into the top left field
- **THEN** only its top left corner is sharp, the field for all corners shows "Mixed", and the row says "0, 12, 12, 12"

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

### Requirement: Markdown switch in the inspector
With only notes selected, and while the note tool is active, the inspector SHALL show the
Markdown switch of `formatted-text` in the row Format and its popup, as two buttons, Markdown and Plain.
The one the notes share, or the one for new notes, SHALL be pressed, and neither when the
selected notes differ. The quick bar SHALL NOT show it.

#### Scenario: The note tool shows Markdown
- **WHEN** the note tool is active after the page loads
- **THEN** Format says Markdown, and its popup shows Markdown pressed

#### Scenario: A plain and a Markdown note selected
- **WHEN** the user selects a note with Markdown on and one with it off
- **THEN** the inspector shows Markdown and Plain with neither pressed, and picking Markdown turns it on for both

### Requirement: Text of shapes and texts in the inspector
With shapes, connectors or texts selected, and while the tool of one is active, the row Format and its popup SHALL show the Markdown switch of `formatted-text` as two buttons, Markdown and Plain. Font SHALL hold
the size of their texts, also that of connectors, and Layout the alignment and the fit of the text in shapes. The value the objects share, or that of new objects, SHALL look selected, none when they differ. The quick bar SHALL show neither the switch nor the alignment and the fit.

#### Scenario: The shape tool shows Markdown
- **WHEN** nothing is selected and the shape tool is active after the page loads
- **THEN** the inspector shows Markdown pressed, and no text alignment

#### Scenario: A plain and a Markdown shape selected
- **WHEN** the user selects a shape with Markdown on and a text with it off
- **THEN** the inspector shows Markdown and Plain with neither pressed, and picking Markdown turns it on for both

#### Scenario: The text of an arrow in the inspector
- **WHEN** the user selects a new arrow
- **THEN** the inspector shows the text size with 16 pressed, and Markdown pressed

### Requirement: Mind map colours in the inspector
For one selected mind map the inspector SHALL show, above its source, what its colours tell apart: Off,
By depth or By branch, also while the mind map editor is open. It SHALL list the colours in use: the
root's, then one for each level, or for each main branch with its name, at most eleven. A click on one
SHALL open the colour popup, without kinds and opacity, and the board SHALL follow it. On a dark colour the text SHALL be white, but not in the look Mermaid.

#### Scenario: Colours of a mind map by depth
- **WHEN** the user selects a mind map with three levels below the root, coloured by depth
- **THEN** the inspector lists the colours of Root, Level 1, Level 2 and Level 3

#### Scenario: Change the colour of a level
- **WHEN** the user picks a dark violet for Level 2
- **THEN** all nodes of the second level are dark violet with white text

#### Scenario: Colours by branch
- **WHEN** a mind map has the main branches "Food" and "Travel" and the user chooses By branch
- **THEN** each main branch has one colour with everything below it, and the inspector lists Root, Food and Travel

### Requirement: Mind map colours are kept in the source
The choice of what a mind map's colours tell apart and every colour the user changed SHALL be written into the settings of the diagram's
source, and nothing else there SHALL change. While the source sets colours itself, a Reset colours
button SHALL take them out. Off SHALL take the choice and the colours out; choosing By depth or By
branch again during the same visit SHALL bring the user's colours back.

#### Scenario: A colour in the source
- **WHEN** the user picks `#7048e8` for Level 2 of a mind map whose settings hold a title
- **THEN** the source's settings name that colour for the second level, and the title is unchanged

#### Scenario: Colours off and on again
- **WHEN** the user changed the colour of Level 1 of a mind map in Plain, chooses Off and then By depth
- **THEN** the map is grey after Off, and has the user's colour for Level 1 again after By depth

#### Scenario: Reset the colours
- **WHEN** a mind map sets a colour of its own and the user clicks Reset colours
- **THEN** the map has the colours of its look, and the source's other settings are unchanged

### Requirement: Convert a flowchart from the inspector
For one Mermaid flowchart whose source has no error, the inspector SHALL show a button Convert to shapes below
Open editor, which does what the item in the More menu does (see `flowchart-conversion`).

#### Scenario: Convert from the inspector
- **WHEN** a flowchart is selected and the user clicks Convert to shapes in the inspector
- **THEN** its boxes and arrows are on the board as shapes and connectors

### Requirement: Text colour in the inspector
With a shape selected that has a text, the inspector SHALL have a row Text for the colour of it. Its popup SHALL offer As the outline first, then the colours, white among the few. What the texts share SHALL look
selected, nothing when they differ.

#### Scenario: Texts that differ
- **WHEN** a rectangle with white text and one whose text is as the outline are selected
- **THEN** nothing looks selected in the popup of Text, and picking As the outline makes both texts follow their outlines

### Requirement: Select connected in the inspector
When Select connected would add something to the selection, the inspector SHALL show a button for it, as
the More menu does (see `quick-bar`). See `selection` for what it adds.

#### Scenario: Select connected in the inspector
- **WHEN** an arrow goes from one rectangle to another, and the user selects the first and presses Select connected in the inspector
- **THEN** both rectangles and the arrow are selected, and the inspector no longer has the button

#### Scenario: Connected while selected
- **WHEN** a rectangle nothing is connected to is selected, and another person in the room draws an arrow from it to another rectangle
- **THEN** the inspector shows Select connected

### Requirement: Long lines of code in the inspector
Below the Markdown switch the inspector SHALL show for the selected notes, shapes, connectors and texts with a width whether
long lines of code wrap (see "Long lines of code" in `formatted-text`), as two buttons, Wrap and Cut off,
while one of them shows a code block. The one they share SHALL be pressed, and neither when they differ.
The quick bar SHALL NOT show it.

#### Scenario: The switch for long lines
- **WHEN** the user selects a note without a code block, and then two notes with one, of which one cuts its lines off
- **THEN** the inspector shows no Wrap and Cut off for the first, and for the two both with neither pressed, and picking Cut off sets both notes

### Requirement: Font in the inspector
With notes, shapes, connectors or texts selected, and while the tool of one is active, the inspector SHALL show the
four fonts, each name in its own font. The one the objects share, or that of new objects, SHALL be pressed, none
when they differ. For objects without a font it SHALL say that they are in the system's.

#### Scenario: Objects in different fonts
- **WHEN** a text in Serif and a note in Mono are selected, one after the other, and then two texts in different fonts together
- **THEN** the inspector shows Serif pressed, then Mono, and then none

### Requirement: What is selected
With something selected, the inspector's heading SHALL say what it is. One object SHALL go by its kind, a shape by
the name the chooser has for it, and a connector as Arrow when it has a head, else Line. Several objects of one kind
SHALL be counted with its name, such as "3 notes", and mixed ones as "5 objects", with each kind and its
number in the tooltip and for screen readers.

#### Scenario: One object
- **WHEN** the user selects a note and then a rectangle
- **THEN** the heading says Note and then Rectangle

#### Scenario: A line that gets a head
- **WHEN** a line without heads is selected and the user picks an arrow as its end
- **THEN** the heading changes from Line to Arrow

#### Scenario: Several of one kind
- **WHEN** the user selects three notes
- **THEN** the heading says "3 notes", and has no menu for the ID

#### Scenario: Mixed objects
- **WHEN** the user selects a rectangle and two notes
- **THEN** the heading says "3 objects", and its tooltip "2 notes, 1 rectangle"

#### Scenario: A locked object is named too
- **WHEN** the user selects a locked note
- **THEN** the heading says Note, and that it is locked

### Requirement: The type of a diagram
A Mermaid diagram SHALL be named by its type, such as "Flowchart (Mermaid)", also for types the toolbar does not
offer, so that it is told apart from a drawing made of shapes. The type SHALL be read from the source after its
settings, directives and comments. Where it cannot be read, the name SHALL be "Mermaid diagram".

#### Scenario: A Mermaid diagram
- **WHEN** the user selects a sequence diagram whose source starts with settings and a comment, and then one whose type Mermaid does not know
- **THEN** the heading says "Sequence diagram (Mermaid)" and then "Mermaid diagram"

### Requirement: The short ID
For one selected object a menu behind three dots beside the heading SHALL hold the first eight characters of its ID, and a click on them SHALL copy them,
also on a page that is no secure context. After that the item SHALL say Copied for a moment, and never for another
object. With several objects selected there SHALL be no such menu. The tool for coding agents takes these characters as the object's name (see `room-agent`).

#### Scenario: Copy the ID
- **WHEN** one object is selected, and the user opens the menu beside the heading and clicks the ID
- **THEN** the clipboard holds the eight characters, the item says Copied, and keys still go to the board

#### Scenario: Another object after copying
- **WHEN** the user copies the ID of a rectangle, at once selects another one and opens the menu
- **THEN** the menu shows the ID of the other one, not Copied

### Requirement: The look in the inspector
When the selection holds at least one diagram, the inspector SHALL show the looks Board, Mermaid and Plain (see
`mermaid-diagrams`), with the one that all selected diagrams share pressed. A click SHALL give it to all of them.

#### Scenario: Diagrams of two looks
- **WHEN** the user selects a diagram in Board, one in Plain and a rectangle
- **THEN** the inspector shows the looks with none pressed, and no source

### Requirement: Mind map colours in each look
The colours the inspector lists for a mind map SHALL be those it is drawn with; in the look Mermaid these are the
outlines, and the inside stays light. Off SHALL be offered only in Plain, since the other looks have no grey map:
there a map whose source does not ask for colours SHALL show By branch.

#### Scenario: Colours in the look Mermaid
- **WHEN** the user gives a mind map coloured by depth the look Mermaid and picks `#7048e8` for Level 1
- **THEN** the first level has an outline in that colour, a light inside and dark text

#### Scenario: No Off outside Plain
- **WHEN** a mind map in Board whose source does not ask for colours is selected
- **THEN** By branch is pressed and there is no Off, and after choosing Plain there is, pressed

### Requirement: Where a stuck end stops in the inspector
For each end of the selected connectors that sticks to an object other than a frame, the inspector SHALL offer At the edge and
At its place, below the heads of that end, with the one the ends share looking selected. A pick SHALL change that
end of all selected connectors whose end sticks, as one change, and SHALL leave the place the end sticks to and the style of new connectors as they are.
For an end that sticks to nothing there SHALL be no such choice.

#### Scenario: Let an arrow go on into the picture
- **WHEN** an arrow from the empty board stops at the edge of an image and the user picks At its place for its end
- **THEN** the arrow is drawn to the place in the image it was aimed at, one undo takes it back to the edge, and nothing is offered for its start

#### Scenario: Arrows that differ
- **WHEN** two arrows to a rectangle are selected, one that stops at the edge and one at its place
- **THEN** neither choice looks selected, and picking At the edge lets both stop at the outline

### Requirement: Text width in the inspector
With texts selected the inspector SHALL show the width they share in the row Layout and in a number field in its popup:
empty with the word "Auto" when they have none, with "Mixed" when they differ. A number typed there SHALL give all of
them that width, but not less than their text size, as one change. The quick bar SHALL NOT show it, and the text tool SHALL
NOT offer it for new texts.

#### Scenario: Type a width
- **WHEN** two texts without a width and a rectangle are selected and the user types 200 into the width of the text
- **THEN** both texts have a width of 200, the rectangle is unchanged, and Ctrl+Z takes the width from both

### Requirement: Take the width away in the inspector
A button beside the text width SHALL take the width away from all selected texts as one change. It SHALL be disabled
when none has one.

#### Scenario: Take the width away in the inspector
- **WHEN** a text with a width is selected and the user presses the button beside the field
- **THEN** the text's lines break only where typed, the field shows "Auto", and the button is disabled

### Requirement: Typing in the inspector's fields
What the user types into a field of the inspector SHALL go to the objects it was typed for, also when the next press is on
the board, on another object, on a tool or on another control. A field for a number that is left empty SHALL change
nothing and show the old value again. The same fields in the Details and Grids popovers SHALL do the same.

#### Scenario: A width and a press on another object
- **WHEN** one of two rectangles is selected, the user types 12 into the width's field and clicks the other rectangle
- **THEN** the first rectangle is 12 wide, the other one is selected and as wide as before

#### Scenario: A frame's name and a press on the board
- **WHEN** a frame is selected, the user types "Plan" into Name and clicks the empty board
- **THEN** the frame is named "Plan" and nothing is selected

#### Scenario: A number and a press on a tool
- **WHEN** a frame with columns is selected, the user types 6 into Count and clicks the pen in the toolbar
- **THEN** the frame has 6 columns and the pen is active

### Requirement: Leave a field of the inspector
Enter in a field of one line in the inspector SHALL take what was typed and leave the field. Escape SHALL leave every field: a text SHALL
be kept as typed, and a number SHALL be dropped, so that the field and the board show the old value again. After both the selection SHALL stay,
and the next key SHALL go to the board, or to the mind map editor while it is open. A popup of the inspector SHALL stay open, and the next Escape SHALL close it.

#### Scenario: Enter, then Delete
- **WHEN** a frame is selected and the user types "Plan" into Name, presses Enter and then Delete
- **THEN** the frame was named "Plan" and is deleted

#### Scenario: Escape keeps a text
- **WHEN** an image is selected and the user types into its description and presses Escape
- **THEN** the image has the description and is still selected, and the next Escape selects nothing

#### Scenario: Escape drops a number
- **WHEN** a rectangle 3 wide is selected and the user types 12 into the width's field and presses Escape
- **THEN** the field shows 3 again, the rectangle is 3 wide and still selected, and there is no change to undo for it

### Requirement: Settings of a mixed selection
The inspector SHALL have the row of a setting when at least one selected object has it, whatever else is selected. A pick
SHALL change the objects that have the setting and leave the others as they are, also between a note's paper and the colour of a line. Where those that have it differ,
the row SHALL say that they do, by naming the values when there are few and else their number, and no value SHALL look selected in its popup.

#### Scenario: A note and a shape together
- **WHEN** a note in Sans with Markdown on and a rectangle with text in Serif with Markdown off are selected
- **THEN** Font says "2 fonts" and Format names both, and picking Mono sets both, and picking light blue as the fill only the rectangle

#### Scenario: The colours of a note and a shape
- **WHEN** a yellow note and a red rectangle are selected, and the user picks pink in the popup of Paper and blue in that of Outline
- **THEN** the note is pink, the rectangle's outline is blue, and the quick bar shows no colours

#### Scenario: Several widths
- **WHEN** objects with the widths 2, 3 and 6 are selected
- **THEN** Stroke names the three widths, and the field in its popup shows "Mixed"

### Requirement: Position and size
Right below the heading one row SHALL show the box around the selection: X and Y of its top left corner, W and H, in board units, rounded to at most one decimal place, and
the angle and the opacity when they are not 0° and 100%. Its popup SHALL have a field for each. The row SHALL show for every selection. It and the fields SHALL follow the objects while the
user or somebody else in the room drags or resizes them. Showing a value SHALL NOT change the object.

#### Scenario: Read the position and size
- **WHEN** a rectangle with its top left corner at (650, 200), 200 wide and 100 high, is selected
- **THEN** the row shows 650, 200, 200 and 100, and neither an angle nor an opacity

#### Scenario: A turned and faded shape
- **WHEN** a shape at 30° with an opacity of 40% is selected
- **THEN** the row also shows 30° and 40%

#### Scenario: The fields follow a drag
- **WHEN** the user drags a selected rectangle 50 to the right and has not released it yet
- **THEN** X in the row is 50 more

#### Scenario: Somebody else drags it
- **WHEN** Anna has a rectangle selected and Stefan drags it 100 to the right and has not released it yet
- **THEN** X on Anna's page is 100 more, in the row and in the open popup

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

### Requirement: Colour and width without an outline
While all selected shapes have no outline, or new shapes would have none, and nothing else selected has a line, Outline SHALL say None and there SHALL be no row Stroke. When one of them has an outline, or another
selected object a line, Stroke SHALL show what those with a line share.

#### Scenario: The rows go and come back
- **WHEN** a filled rectangle is selected and the user picks None and then red in the popup of Outline
- **THEN** the row Stroke goes with the first pick and is back after the second, solid and as wide as before

#### Scenario: One of several has an outline
- **WHEN** a filled shape without an outline and a red one with an outline 6 wide are selected
- **THEN** Stroke says 6, and Outline says that the two differ

### Requirement: The angle in the inspector
Below W and H the inspector SHALL show the angle of a single image, shape or text, in degrees clockwise from 0 to below 360, rounded to at most one decimal
place. It SHALL follow the object while it is rotated. A typed value SHALL turn the object to that angle about its middle, as one change; whole
turns SHALL not count, so that 450 and 90 are the same, and -90 is 270. For other objects and several of them there SHALL be no angle.

#### Scenario: Type an angle
- **WHEN** an image is selected and the user types 30 into its angle and presses Enter
- **THEN** the image lies at 30°, its middle where it was, and one Ctrl+Z makes it upright

#### Scenario: More than a whole turn
- **WHEN** the user types 450 into the angle, and then -90
- **THEN** the angle shows 90, and then 270

#### Scenario: No angle for a note
- **WHEN** a note is selected
- **THEN** the inspector shows no angle

#### Scenario: Type the angle of a shape
- **WHEN** a shape is selected and the user types 37.5 into its angle and presses Enter
- **THEN** the shape lies at 37.5°, its middle where it was

### Requirement: Position and size at an angle
For a single object at an angle that is no multiple of 90°, X and Y SHALL be the top left corner of the upright box around it, and W and H
its own width and height, which a typed value changes along its own sides, its own top left corner staying where it is. At a multiple of 90° all four SHALL be those of the
box it takes on the board.

#### Scenario: Type the width of a rotated image
- **WHEN** an image 200 wide that lies at 30° and does not keep its proportions is selected and the user types 300 into W
- **THEN** it is 300 wide along its own side, at 30°, and its own top left corner is where it was

#### Scenario: The size of an image on its side
- **WHEN** an image 400 wide and 300 high is turned by 90°
- **THEN** W shows 300 and H shows 400

### Requirement: Larger steps in a field for a number
In a field of the inspector for a number that the up and down arrow keys change by a step, Shift with one of them SHALL go ten steps (see
"Shift and Ctrl change a step" in `keyboard-shortcuts`), within the field's limits. Each press SHALL be one change. The same fields in the
popovers of the quick bar SHALL do the same.

#### Scenario: Larger steps in a field
- **WHEN** a rectangle 3 wide is selected and the user presses Shift and the up arrow key in X, in Corner radius and in the exact width, and then Shift and the down arrow key five times in the last
- **THEN** X and the radius are 10 larger and the width is 4, then 0.5

### Requirement: The width of a text on its side
For a text at 90° or 270° H SHALL be the length of its lines, and a value typed there SHALL set where they wrap, as W does for a text at any other angle.

#### Scenario: Wrap a text on its side
- **WHEN** a text at 270° is selected and the user types half its height into H
- **THEN** its lines wrap at that length, and its size stays

### Requirement: Angles and hole in the inspector
While arcs are selected, the inspector SHALL have a row Arc with their angles, whose popup SHALL have fields for the start and the end in degrees, and, while one of them has a
fill, one for the hole in percent of the radius, up to 99. A number outside 0 to 360 SHALL count as the angle it stands for on the clock. What
differs between the arcs SHALL show as "Mixed". For new arcs there SHALL be no such row.

#### Scenario: Type an angle
- **WHEN** an arc is selected and the user types -90 as its start
- **THEN** it starts at 270°, and the field says so

#### Scenario: The hole comes with the fill
- **WHEN** an arc without a fill is selected and the user picks a fill
- **THEN** the field for the hole appears, with 0

#### Scenario: Arcs that differ
- **WHEN** two arcs with different ends are selected and the user types an end
- **THEN** the field had shown "Mixed", and both have that end

### Requirement: Ends in the inspector
The popup of Stroke SHALL offer Round and Flat after the style, only while something selected, or a new
object of the active tool, has an end to show as either: an arc without a fill that is not a full ring, or a connector with an end without a
head, neither of them dotted.

#### Scenario: The ends come and go
- **WHEN** a line is selected and the user makes it dotted, and then solid with a head at each end
- **THEN** the choice is there at first, and gone after each of the two

#### Scenario: No ends for a pie piece
- **WHEN** an arc is selected and the user picks a fill
- **THEN** the choice of ends is gone

### Requirement: Weight and letter spacing in the inspector
For texts and shapes, and for new ones, the inspector SHALL show the three weights below the font, and below them the
letter spacing in percent of the text size. The arrow keys SHALL change it by 1, with Shift by 10, and a number outside -5 to 50
SHALL become the nearest one inside. When the objects differ, no weight SHALL be pressed and the field SHALL say "Mixed".
The quick bar SHALL show neither.

#### Scenario: Type a letter spacing
- **WHEN** a text is selected and the user types 12 into the letter spacing, and then 80
- **THEN** the text has 12% and then 50%, each as one change

#### Scenario: Weights that differ
- **WHEN** a semibold text with a letter spacing of 10% and a regular shape without one are selected
- **THEN** no weight is pressed and the letter spacing says "Mixed", and picking Medium makes both medium

#### Scenario: Where there is no weight
- **WHEN** only a note, or only an arrow, is selected
- **THEN** the inspector shows neither weights nor a letter spacing

### Requirement: Opacity in the inspector
For a selection that is not locked and not only frames, the popup of the position and size SHALL have the opacity below them,
with a slider and a field in percent. With whole groups selected it SHALL show and set the groups' opacity, inside a
group that of the selected objects. Each group and each object outside one SHALL get the value for itself. Where they
differ, it SHALL say Mixed.

#### Scenario: Fade a group in the inspector
- **WHEN** a group is selected and the user types 40 in the Opacity field
- **THEN** the group has 40%, its objects still have 100% each, and Ctrl+Z brings the group back to 100%

#### Scenario: Fade an object inside a group
- **WHEN** the user picks one object inside a group of 40% and types 50
- **THEN** the object has 50%, and the group still has 40%

#### Scenario: Several opacities
- **WHEN** an object of 100% and one of 40% are selected and the user types 70
- **THEN** the field said Mixed before, and both have 70%

#### Scenario: No opacity for a frame
- **WHEN** a frame alone is selected
- **THEN** the popup has no opacity

### Requirement: Dragging the opacity
While the slider is dragged the board SHALL show the opacity, and letting go SHALL make it one change. Escape SHALL give the
drag up.

#### Scenario: Drag the opacity
- **WHEN** the user drags the slider to the left, presses Escape, and then drags it again and lets go
- **THEN** the board shows each opacity on the way, the first drag changes nothing, and the second is one change

### Requirement: Shadows in the inspector
While shapes or images are selected or the shape tool is active, the popup of Shadow SHALL offer None, Raised, Sunken and Custom…. While one of the shadows is custom, it SHALL also show the
offset to the right and down, the blur, and Outside or Inside, and there SHALL be a row Shadow colour, with a colour popup without kinds.
While no fill lets a shadow be seen, the popup SHALL say so.

#### Scenario: The settings of a custom shadow
- **WHEN** a raised shape is selected and the user picks Custom…
- **THEN** the offset, blur and side appear in the popup and the row Shadow colour in the panel, which were not there before

#### Scenario: A shadow without a fill
- **WHEN** the user picks Raised for a shape without a fill
- **THEN** the popup says that the shadow shows once the shape has a fill

### Requirement: Shadows of several objects
What the shadows of the selected objects do not share SHALL show as "Mixed" or with nothing selected. A setting of a custom shadow SHALL change custom shadows only, and a number past a
limit SHALL be taken as that limit.

#### Scenario: Shadows that differ
- **WHEN** a raised shape and one with a custom shadow are selected and the user types 20 as the blur
- **THEN** none of the four was shown as chosen, the custom shadow has a blur of 20, and the other shape is still raised

### Requirement: Corners of a polygon in the inspector
While a polygon is selected, the popup of Corners SHALL offer Sharp and Smooth, which set all corners of every selected polygon and leave other
objects as they are. Neither SHALL be chosen while the corners differ (see "Smooth and sharp corners" in `move-and-resize`).

#### Scenario: Make all corners smooth
- **WHEN** a polygon with one smooth corner is selected, and the user chooses Smooth in the inspector and then presses Ctrl+Z
- **THEN** neither button is chosen at first, then all corners are smooth and Smooth is chosen, and then only the one is smooth again

### Requirement: Gradients in the inspector
While shapes are selected or the shape tool is active, the popup of Fill SHALL offer Linear and Radial beside None and Plain. While the shapes share a
kind of gradient, it SHALL also show the two colours (see "The two colours of a gradient") and a button that swaps them. Shapes with different kinds SHALL show none of the four as chosen, and the few colours, of which a pick makes all fills plain.

#### Scenario: Settings once there is a gradient
- **WHEN** a rectangle with a plain fill is selected and the user picks Linear
- **THEN** the bar with two colours, the swap and the angle appear, which were not there before

#### Scenario: The second colour and its swap
- **WHEN** the user picks light green as the second colour and then swaps the colours
- **THEN** the gradient starts light green and ends in the colour it had started with

### Requirement: The place of a gradient in numbers
For linear gradients of shapes on the board the popup of Fill SHALL show the direction in degrees from the top, clockwise, and for radial ones the
centre in percent of the width and the height and the reach in percent, where 50 goes from the middle to the edges. A typed angle SHALL turn the
gradient about its middle, and it covers as much of the shape as before. For new shapes the numbers SHALL NOT show.

#### Scenario: The centre and the reach
- **WHEN** a shape with a radial gradient is selected and the user types 25 as the centre's X and 100 as the reach
- **THEN** the gradient starts a quarter from the left and reaches as far as the shape is wide

#### Scenario: Type the direction
- **WHEN** a shape with a gradient from top to bottom is selected and the user types 90 as the angle
- **THEN** the gradient goes from the left edge to the right one

### Requirement: Settings follow a drag
The rows SHALL show the present values while a drag on the board changes them, whether the user or somebody else in the room drags, a gradient with its dot. So SHALL the
fields in the panel, and those of an open popup while somebody else drags; one's own drag starts with a press on the board, which closes the popup.
A field for a number in which somebody is typing SHALL keep what was typed until it is taken or dropped.

#### Scenario: The angles follow the end of an arc
- **WHEN** the user drags the end of a selected arc from 90° to 120° and has not released it yet
- **THEN** the row Arc says 120° as its end, and after Escape 90° again

#### Scenario: A gradient follows its handles
- **WHEN** the user drags an end of a linear gradient from the bottom to the right side and has not released it yet
- **THEN** the dot in the row Fill shows the gradient in its new direction, and the popup opened after the release its new angle

#### Scenario: The text width follows a dragged side
- **WHEN** the user drags the right side of a text 300 wide 60 to the right and has not released it yet
- **THEN** the row Layout says "360 wide"

#### Scenario: The settings follow a scaling
- **WHEN** the user drags a corner of a shape with Alt to twice its size and has not released it yet
- **THEN** the rows Stroke, Corners and Font name twice the width, radius and text size they did

#### Scenario: Somebody else turns an arc
- **WHEN** Anna has the popup of Arc open and Stefan drags the end of her arc to 130° and has not released it yet
- **THEN** the field for the end on Anna's page shows 130

#### Scenario: A typed number stays during a drag
- **WHEN** Anna types 7 as the end of an arc while Stefan drags that end, and presses Escape after he has let go
- **THEN** the field shows 7 until then, and afterwards the end that Stefan gave it

### Requirement: Swap heads in the inspector
Below the heads in the popups of Start and End the inspector SHALL show a button Swap heads, with a tooltip, when
the More menu has that item (see `quick-bar`). For the connector tool with nothing selected there SHALL be no such button. See
`drawing-style` for what it does.

#### Scenario: Swap heads in the inspector
- **WHEN** an arrow is selected and the user presses Swap heads in the popup of End
- **THEN** Start shows the open arrow and End says None, and pressing it again turns them back

#### Scenario: No swap for the connector tool
- **WHEN** nothing is selected and the connector tool is active with Arrow
- **THEN** the popups of Start and End show the heads, and no Swap heads

### Requirement: The board shows a number while it is typed
While the user types into a field for a number, the board SHALL show the objects as leaving the field then would make them, for
each value on the way as well. With no number in the field, as when it is empty or holds only a minus, the board SHALL show
them as they are. It SHALL hold for every field for a number in the inspector, and for the same fields in the quick bar and
the Grids popover.

#### Scenario: A number shows while it is typed
- **WHEN** an arc from 0° to 90° is selected, and the user types 120 into the field for its end and then presses Enter
- **THEN** the arc ends at 1°, at 12° and at 120° after the three digits, and one Ctrl+Z after Enter takes it back to 90°

#### Scenario: No number in the field
- **WHEN** a rectangle 200 wide is selected, and the user types 300 into W, empties the field and types a minus
- **THEN** the board shows it 300 wide, and then 200 wide both times

#### Scenario: A number outside the limits
- **WHEN** a rectangle is selected and the user types 80 into the width of its outline, which goes to 50
- **THEN** the board shows the outline 50 wide, and it is 50 wide after Enter

#### Scenario: Type a grid's number in the popover
- **WHEN** the Grids popover of a frame with columns is open and the user types 6 into Count, and then presses Escape
- **THEN** the board shows 6 columns, and then as many as before, with the popover open and nothing to undo for it

### Requirement: A typed number is one change
What the board shows while a number is typed SHALL be no change: it SHALL NOT be saved or undone. Leaving the field or Enter SHALL
make the number typed last one change.

#### Scenario: Three digits, one change
- **WHEN** a rectangle is selected, and the user types 120 into Y and clicks the empty board
- **THEN** its Y is 120, and one Ctrl+Z takes it back to where it was

### Requirement: Others while a number is typed
In a room only the person who types SHALL see the number on the board until it is a change. When somebody else changes the
objects meanwhile, the board SHALL show that change together with the number, and what somebody else deleted SHALL stay deleted.
Undo SHALL then take back only the typed number.

#### Scenario: Only the one who types sees it
- **WHEN** Anna types 700 into X of a rectangle at 300 that Stefan sees as well, and then presses Enter
- **THEN** the rectangle is at 300 on Stefan's page until Enter, and then at 700

#### Scenario: Somebody else changes it meanwhile
- **WHEN** Anna types 700 into X of a rectangle, Stefan moves it down and paints it blue, and Anna presses Enter and Ctrl+Z
- **THEN** her board shows it blue, lower and at 700 before Enter, and after Ctrl+Z blue, lower and at the X it had

#### Scenario: Somebody else deletes it meanwhile
- **WHEN** Anna types into a field for a rectangle and Stefan deletes the rectangle
- **THEN** it is gone from both boards and stays gone, Anna has no change to undo for it, and new objects look as before

### Requirement: The page stays while a number is typed
While a number is typed, the inspector, the quick bar, the popover and the field SHALL stay where they are, whatever the number does
to the objects, and the field SHALL keep what was typed and its cursor.

#### Scenario: Nothing moves while a number is typed
- **WHEN** a text is selected and the user types 120 as its size, into the inspector or into the quick bar's control
- **THEN** the field and the quick bar are where they were after each digit, and the field holds what was typed

### Requirement: One row for each property
Below the heading the inspector SHALL have one row for each property of the selection, or, with nothing selected, of new objects of the
active tool: its name, the present value and, where one helps, a small preview of it. Only rows that apply SHALL show. The rows SHALL say what the
objects are; the choices SHALL be in the row's popup and nowhere in the panel. A row SHALL be one button over its whole width.

#### Scenario: Read a rectangle
- **WHEN** a rectangle filled light blue with a red dashed outline 6 wide and the text "API" is selected
- **THEN** the rows say Fill `#d0ebff`, Outline `#e03131`, Text As the outline, Shape Rectangle, Corners 0, Stroke 6 with a dashed line, Shadow None, Font Sans 24, Layout Centred, shrinks and Format Markdown, and the panel shows no swatches and no fields

#### Scenario: A click anywhere on a row
- **WHEN** a rectangle is selected and the user clicks the empty space between the name and the value of Stroke
- **THEN** the popup of Stroke opens

### Requirement: The order of the rows
The rows SHALL keep one order for every selection and tool. First come the colours: Fill, Outline or Line, Text and Paper. Then come Shape, Corners, Arc, Stroke,
Shadow, Shadow colour, Route, Start, End, Font, Layout and Format. The row for the line colour SHALL be called Outline for shapes and frames alone, and Line when a
connector or a pen stroke is selected as well.

#### Scenario: The rows of an arrow
- **WHEN** the user selects an arrow
- **THEN** the rows are Line, Stroke, Route, Start, End, Font and Format, in this order

#### Scenario: The rows of a note
- **WHEN** the user selects a note
- **THEN** the rows are Paper, Font and Format, in this order

#### Scenario: The rows of a text
- **WHEN** the user selects a text
- **THEN** the rows are Text, Font, Layout and Format, in this order

#### Scenario: The rows of a tool
- **WHEN** nothing is selected and the shape tool is active after the page loads
- **THEN** the rows are Fill, Outline, Shape, Stroke, Shadow, Font and Format, for new shapes

### Requirement: The value of a colour
A colour's row SHALL show a dot in that colour and its hex value, `#rrggbb`, with the two digits of its opacity only when it is see-through. A gradient SHALL
show as a dot with the gradient and the word Linear or Radial. A shape without a fill or an outline SHALL show None, and a text
without a colour of its own As the outline.

#### Scenario: Colours in words and digits
- **WHEN** a rectangle has the fill `#d0ebff`, and then `#d0ebff80`, a linear gradient, and no fill
- **THEN** the row Fill says `#d0ebff`, `#d0ebff80`, Linear and None

#### Scenario: Two colours
- **WHEN** a red and a blue rectangle without fills are selected
- **THEN** Outline shows a red and a blue dot side by side and says "2 colours", and Fill says None

### Requirement: Only what is set shows in a value
A row that stands for several settings SHALL name the usual ones always and the others only when they are set. Font SHALL name the font and the size, and the
weight and the letter spacing when they are not the default; Stroke the width and the style, and flat ends; Corners one number, or four when the corners
differ; Format how long lines of code show when they are cut off.

#### Scenario: A title
- **WHEN** a text in Sans of size 26 is selected, and the user makes it semibold and gives it a letter spacing of 8%
- **THEN** Font says "Sans 26" at first, and names Semibold and 8% afterwards

#### Scenario: Corners that differ
- **WHEN** a rectangle with a radius of 14 at its two upper corners and 0 at its lower ones is selected
- **THEN** Corners says "14, 14, 0, 0"

### Requirement: The popup of a row
A click on a row SHALL open its choices in a popup, with the row's name as its heading, and the row SHALL look active while it is open. One popup SHALL be open at
a time: a click on another row SHALL show that row's popup instead. A popup SHALL open no further popup or menu. What a requirement
here says the inspector shows or offers as a choice or a field SHALL be in the popup of its row, with the present value looking selected.

#### Scenario: Switch to another row
- **WHEN** the popup of Fill is open and the user clicks Stroke
- **THEN** the popup of Stroke is open, that of Fill is closed, and only Stroke looks active

### Requirement: Changes in a popup of the inspector
A choice in a popup SHALL apply at once, without a button to confirm it, as one change, and SHALL leave the popup open. Dragging a control in it SHALL show each value on
the board and SHALL be one change when it is let go. The rows and the popup SHALL follow at once, also when undo or somebody else in the room changed the objects.

#### Scenario: Try several fills
- **WHEN** a rectangle is selected and the user clicks light blue and then light green in the popup of Fill
- **THEN** the popup is still open, the rectangle is light green, and Ctrl+Z makes it light blue with the popup still open

#### Scenario: Somebody else changes the fill
- **WHEN** Anna has the popup of Fill open for a rectangle and Stefan makes the rectangle light red
- **THEN** light red looks selected in Anna's popup, and her row says `#ffe3e3`

### Requirement: How a popup of the inspector closes
A click on its own row, Escape and a press outside the popup SHALL close it. Escape SHALL do nothing else; a press on the board, a tool or another control SHALL also
do what it does. The popup SHALL close as well when something else is selected, another tool is chosen, the inspector is collapsed or its row goes.
What was being typed or dragged then goes by "Typing in the inspector's fields".

#### Scenario: Escape closes only the popup
- **WHEN** a rectangle is selected with the popup of Shadow open and the user presses Escape twice
- **THEN** the first press closes the popup with the rectangle still selected, and the second selects nothing

#### Scenario: A press on another object
- **WHEN** the popup of Fill is open for one of two rectangles and the user clicks the other one on the board
- **THEN** the popup is closed and the other rectangle is selected

#### Scenario: The object goes
- **WHEN** Anna has a popup open for a rectangle and Stefan deletes the rectangle
- **THEN** the popup is closed

### Requirement: Where a popup of the inspector shows
The popup SHALL be to the left of the inspector, beside it and not over it, at the height of its row, moved up as far as it needs to be wholly in the window. Where the
window is too low for it, its content SHALL scroll. It MAY lie over the board, the quick bar and the overview map. It SHALL stay in its place while it is open, unless
its size changes.

#### Scenario: The popup of the last row
- **WHEN** the window is 600 pixels high and the user opens the popup of Format for a rectangle, and then that of Fill
- **THEN** each is wholly in the window, left of the inspector, and covers no row

### Requirement: The popups of the inspector with the keyboard
Tab SHALL reach every row, and Enter or Space on it SHALL open its popup and put the focus on the first control in it. Tab SHALL go through the popup and from there on
to the next row. When Escape closes a popup that has the focus, the focus SHALL go back to its row. After a click on a row with the mouse, keys SHALL go to the
board as before.

#### Scenario: Change a style without the mouse
- **WHEN** a rectangle is selected, the row Stroke has the focus and the user presses Enter, moves to Dashed with Tab and presses Space, and then Escape
- **THEN** the outline is dashed, the popup is closed, Stroke has the focus and the rectangle is still selected

#### Scenario: A key for the board
- **WHEN** the user has opened the popup of Fill with the mouse, clicked light blue and presses Delete
- **THEN** the rectangle is deleted and the popup is closed

### Requirement: How a selected colour looks
A colour that is selected in the popup SHALL have a blue edge inside its circle, which SHALL be as large as the others, without a gap. On a colour too close to that blue a thin white
line SHALL part the two. The chosen end of a gradient SHALL look the same.

#### Scenario: A selected blue
- **WHEN** the colour of a line is blue, and then red
- **THEN** its circle has the blue edge each time and the size of the others, and on blue a white line inside the edge

### Requirement: The colour popup
The popups of all colours SHALL be alike. From top to bottom they SHALL have the kinds, where there are several, the few colours for that property and those used last
(see `drawing-style`), a wheel for hue and saturation, sliders with fields for brightness and opacity, and a field for hex with buttons to copy it, to take a colour with the
loupe and to add it to the palette.

#### Scenario: The popup of an outline
- **WHEN** a red rectangle is selected and the user opens Outline
- **THEN** the popup shows None and Plain with Plain chosen, six line colours with red selected, the wheel, brightness, opacity and `#e03131` as hex

#### Scenario: A colour from the wheel
- **WHEN** the user drags over the wheel in the popup of Outline and lets go
- **THEN** the rectangle showed each colour, one Ctrl+Z brings back its old one, and the popup is still open

### Requirement: All colours in the colour popup
After the few colours, All colours SHALL unfold the whole palette of the board in the popup, with Edit palette…, which SHALL show the list of its colours in the same popup, with a way back.
Whether it is unfolded SHALL hold until the page is reloaded.

#### Scenario: Unfold the palette
- **WHEN** a rectangle is selected, and the user opens Outline, presses All colours and clicks Note purple
- **THEN** the outline is `#d0bfff`, and the popup is open with the palette unfolded, also when the user goes on to Fill

### Requirement: The kinds in the colour popup
The popup of Fill SHALL have None, Plain, Linear and Radial at its top, that of an outline None and Plain, and for frames Thin between them. Text of shapes SHALL have As the outline and Own colour. The colours of lines, of
other texts and of notes SHALL have no kinds. Without a colour, the wheel, the sliders and the hex field SHALL NOT show, and a click on a colour SHALL choose Plain or Own
colour with it. Where the objects differ, no kind SHALL look selected.

#### Scenario: From None to a colour
- **WHEN** a rectangle without a fill is selected, and the user opens Fill and clicks light green
- **THEN** the popup had None chosen and no wheel, and then has Plain chosen, light green selected and the wheel

#### Scenario: No kinds for an arrow
- **WHEN** an arrow is selected and the user opens Line
- **THEN** the popup starts with the colours

### Requirement: The two colours of a gradient
With Linear or Radial the popup of Fill SHALL show a bar with the gradient and one colour at each end, the first on the left. One of them SHALL be chosen, the second when the
popup opens, and every colour picked below SHALL be for that one. A button beside the bar SHALL swap the two.

#### Scenario: Choose the end to colour
- **WHEN** a shape has a gradient from white to blue, and the user opens Fill, clicks light green, then the left end of the bar and light red
- **THEN** the gradient goes from light red to light green

### Requirement: None as the colour of an outline
None in the popup of Outline SHALL take the outline away (see "No outline" in `drawing-style`). Plain or a colour SHALL bring it back as a solid line, Plain in the colour it had, both as
wide as it was, for every selected shape. Where None cannot be picked it SHALL show greyed out, and its tooltip SHALL say that nothing of the shape would be left to see.

#### Scenario: Away and back
- **WHEN** a filled rectangle with a red dashed outline 6 wide is selected, and the user picks None and then Plain
- **THEN** it has no outline, and then a solid red one 6 wide

#### Scenario: A pick brings all outlines back
- **WHEN** a filled shape without an outline and a red one are selected and the user picks blue in the popup of Outline
- **THEN** both have a blue outline

#### Scenario: None cannot be picked
- **WHEN** a rectangle without a fill and a text is selected and the user opens Outline
- **THEN** None is greyed out, a click on it changes nothing, and its tooltip says why

### Requirement: A width of 0
0 typed as the width in the popup of Stroke SHALL take the outline away from the selected shapes that can be without one, as None does, and leave other objects as wide as they are. Where no selected
object can be without its line, it SHALL count as the smallest width.

#### Scenario: Type 0
- **WHEN** a filled rectangle with an outline 3 wide is selected and the user types 0 as its width and presses Enter
- **THEN** it has no outline, Outline says None, the row Stroke and its popup are gone, and Ctrl+Z brings the outline back 3 wide

#### Scenario: Type 0 for an arrow
- **WHEN** an arrow is selected and the user types 0 as its width
- **THEN** it is 0.5 wide

### Requirement: The popup of Font
The popup of Font SHALL show the fonts one below the other, each in its own font, then the size, the weight and the letter spacing where the objects have them. The size SHALL come as a field with buttons for
one less and one more, and after it, called Common, the sizes 16, 24, 36, 64 and 96. The list SHALL scroll when it is longer than its place.

#### Scenario: A size of one's own
- **WHEN** a text of size 24 is selected, and the user opens Font, types 26 as the size and presses the button for one more
- **THEN** the text has the size 26 and then 27, and none of the common sizes looks selected

### Requirement: The popup of Layout
For shapes the popup of Layout SHALL show the alignment, Left, Centre or Right, and the fit, Shrink, Grow or Overflow, with one sentence that says what the chosen fit does. For texts it SHALL show
their width. The tool of new shapes or texts SHALL have no such row.

#### Scenario: What a fit does
- **WHEN** a rectangle with a long sentence is selected, and the user opens Layout and picks Grow
- **THEN** the shape gets as tall as its text needs, the row says Centred, grows, and the popup says that the shape gets taller with its text

#### Scenario: The row says right
- **WHEN** a rectangle with a text is selected, and the user opens Layout and picks the third alignment
- **THEN** it is the one that looks selected, and the row says Right, shrinks

### Requirement: What stands below the rows
Actions on the selection, which are Align, Select connected and Tidy up, SHALL stand below the rows as buttons. So SHALL the fields of an image, a frame and a diagram and the colours of a mind map, each under a
heading. They SHALL work in the panel itself and open no popup, but for the colours of a mind map.

#### Scenario: Align without a popup
- **WHEN** two rectangles are selected
- **THEN** the buttons of Align are in the panel below the rows, and one click aligns the rectangles

#### Scenario: A frame alone
- **WHEN** one frame is selected
- **THEN** the inspector shows its position and size, the rows of its fill and its outline, and below them its name and grids

### Requirement: The colour of a text without its own
Where a selected text takes its colour from the row Outline or Line, as the text of a connector and a loose text beside a shape do, the popup of that row SHALL say that these texts have the colour too.
For texts alone the row SHALL be called Text.

#### Scenario: A loose text beside a shape with a text
- **WHEN** a rectangle with a text and a loose text are selected, and the user picks white in the popup of Text and red in that of Outline
- **THEN** the text in the rectangle is white, the loose text and the outline are red, and the popup of Outline says that other texts have its colour

### Requirement: The style of a frame in the inspector
Selected frames SHALL have the rows Fill, Outline and Stroke, with the popups shapes have. While a frame has its thin edge, Outline and Stroke SHALL say Thin, and while none of them has an outline there SHALL be no row Stroke. Thin in the popup of
Outline SHALL give the selected frames their thin edge back and leave shapes as they are; Plain SHALL give a frame a solid line.

#### Scenario: A new frame in the inspector
- **WHEN** the user selects a new frame
- **THEN** the rows are Fill `#ffffff`, Outline Thin and Stroke Thin, and below them stand its name and its grids

#### Scenario: Away from the thin edge and back
- **WHEN** a new frame is selected and the user picks a width of 6, then dashed, and then Thin in the popup of Outline
- **THEN** its outline is grey and 6 wide, then dashed, and then the thin edge

### Requirement: When a frame can have None
For frames, None in the popup of Fill SHALL be greyed out while none of them has an outline, and None in the popup of Outline while none of
them has a fill. The tooltip SHALL say why.

#### Scenario: None for one and then for the other
- **WHEN** a frame is selected and the user picks None as its outline, looks at Fill, picks Thin again and None as its fill, and looks at Outline
- **THEN** None is greyed out in Fill the first time and in Outline the second time

### Requirement: Copy a link to an object
The menu with the ID of one selected object (see "The short ID") SHALL also hold Copy link. It SHALL copy a link to the object as Markdown (see
"Links on the board" in `formatted-text`), also on a page that is no secure context, and say Copied for a moment. The link's text SHALL be
the object's name as in "Where a link on the board leads", cut off when it is long, with its Markdown marks escaped.

#### Scenario: Copy a link to a frame
- **WHEN** a frame named "Retro *2*" is selected, and the user clicks Copy link in the menu beside the heading, opens a note and pastes
- **THEN** the note's field holds "[Retro \*2\*](#…)" with the first eight characters of the frame's ID, and after Escape the note shows the link "Retro *2*"

#### Scenario: A link to an object without text
- **WHEN** an empty rectangle is selected and the user clicks Copy link
- **THEN** the clipboard holds a link with the text "Rectangle"
