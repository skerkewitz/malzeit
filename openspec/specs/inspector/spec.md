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
- **THEN** the inspector shows the rectangle's colour and width and no text box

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
With objects selected that take a colour, the inspector SHALL show their colours and the width,
the text size for texts, or the note colours for notes, as the quick bar does; for shapes also the
kinds, fills, outline styles, text sizes and text fits, which change only the shapes, and for
rectangles their corners. With nothing selected and a tool active that draws with a style, it
SHALL show that tool's style for new objects, for the shape tool also its kind, fill, outline
style and text size.

#### Scenario: A rectangle selected
- **WHEN** the user selects a red rectangle
- **THEN** the inspector shows the line colours with red selected, the width, the kinds with the rectangle selected, the corners, the fills, the outline styles, the text sizes and the text fits

#### Scenario: The pen active
- **WHEN** nothing is selected and the pen is active
- **THEN** the inspector shows the pen's colour and width for new strokes

#### Scenario: The note tool active
- **WHEN** the note tool is active
- **THEN** the inspector shows the note colours and no width

#### Scenario: The shape tool active
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows the kinds, the line colours, the width, the fills, the outline styles and the text sizes with 24 selected for new shapes, and no text fits

#### Scenario: Change the text fit
- **WHEN** a rectangle holding a long sentence is selected and the user picks overflow in the inspector
- **THEN** the text keeps its size and runs out of the rectangle

#### Scenario: The text tool active
- **WHEN** nothing is selected and the text tool is active
- **THEN** the inspector shows the line colours and the text sizes with 24 selected, and no width

### Requirement: Connectors in the inspector
When connectors are among the selected objects, the inspector's style section SHALL also show
the start heads, the end heads, the line styles and the routes, each with the value the
connectors share looking selected (see "Connector style" in `drawing-style`). With nothing
selected and the connector tool active, it SHALL show them for new connectors, with the size of their texts.

#### Scenario: An arrow selected
- **WHEN** the user selects a straight solid arrow
- **THEN** the inspector shows the line colours, the widths, the start heads with none selected, the end heads with the open arrow selected, the line styles with solid selected and the routes with straight selected

#### Scenario: The connector tool active
- **WHEN** nothing is selected and the connector tool is active with Line
- **THEN** the inspector shows the line colours, the widths, the heads, line styles and routes for new connectors, both heads none, and the text sizes with 16 selected

### Requirement: Locked objects in the inspector
While the selection is locked, the inspector SHALL say so and offer Unlock in place of the
selection's style, diagram, image and Tidy up.

#### Scenario: Unlock in the inspector
- **WHEN** a locked rectangle is selected and the user clicks Unlock in the inspector
- **THEN** the inspector shows the rectangle's colours again, and it can be moved

### Requirement: Align in the inspector
When at least two selected objects or groups can be aligned (see `layout`), the inspector SHALL show
a button for each way to align and to distribute them, those to distribute disabled below three, and
below them the switch Keep first in place.

#### Scenario: Align in the inspector
- **WHEN** two rectangles are selected and the user presses Align left in the inspector
- **THEN** their left edges are in line, and Distribute horizontally cannot be pressed

### Requirement: Frame details
When exactly one frame is selected, the inspector SHALL show, instead of the hint, its name to
edit and its grids, the same list with the same controls as the Grids popover (see `quick-bar`).
A change in either SHALL show in the other at once.

#### Scenario: A frame selected
- **WHEN** the user selects a frame with a grid of columns
- **THEN** the inspector shows the frame's name and one grid, of columns, with its values

#### Scenario: Change in the inspector
- **WHEN** one frame is selected, its Grids popover is open, and the user sets the count of its columns to 6 in the inspector
- **THEN** the frame shows 6 columns, and the popover shows the count 6

### Requirement: Corners in the inspector
The corners SHALL be one number field for the radius of all corners and a button that opens four
fields, one per corner, top left, top right, bottom right and bottom left. The field SHALL show
"Mixed" when the corners or the selected rectangles differ; a number typed there SHALL set all
four corners. A change SHALL apply to every selected rectangle and leave other objects as they
are (see "Corner radius" in `shape-tools`).

#### Scenario: Radius for two rectangles
- **WHEN** two rectangles and an ellipse are selected and the user types 12 into the corners field
- **THEN** both rectangles have a radius of 12 on all corners, the ellipse is unchanged, and Ctrl+Z makes the corners sharp again

#### Scenario: One corner
- **WHEN** a rectangle with a radius of 12 is selected, the user opens the four fields and types 0 into the top left one
- **THEN** only its top left corner is sharp, and the field for all corners shows "Mixed"

### Requirement: Keep proportions in the inspector
When the selection holds shapes, images or notes and is not locked, the inspector SHALL show a
Keep proportions checkbox, in the group Shape where that shows, else in the group Size: ticked when all of them keep their proportions,
clear when none does, and mixed otherwise. Ticking or clearing it SHALL switch the setting for all
of them as one change, which Ctrl+Z undoes, and SHALL leave other selected objects as they are.

#### Scenario: Keep proportions for two objects
- **WHEN** a rectangle, a note and a pen stroke are selected and the user ticks Keep proportions
- **THEN** the rectangle and the note keep their proportions, nothing changes size, and Ctrl+Z switches it off for both again

#### Scenario: A pasted image
- **WHEN** the user pastes a screenshot and selects it
- **THEN** the inspector shows Keep proportions ticked

#### Scenario: Mixed
- **WHEN** a square and a rectangle are selected
- **THEN** the Keep proportions checkbox shows mixed, and ticking it makes both keep their proportions

### Requirement: Markdown switch in the inspector
With only notes selected, and while the note tool is active, the inspector SHALL show the
Markdown switch of `formatted-text` below the note colours, as two buttons, Markdown and Plain.
The one the notes share, or the one for new notes, SHALL be pressed, and neither when the
selected notes differ. The quick bar SHALL NOT show it.

#### Scenario: The note tool shows Markdown
- **WHEN** the note tool is active after the page loads
- **THEN** the inspector shows Markdown pressed below the note colours

#### Scenario: A plain and a Markdown note selected
- **WHEN** the user selects a note with Markdown on and one with it off
- **THEN** the inspector shows Markdown and Plain with neither pressed, and picking Markdown turns it on for both

### Requirement: Text of shapes and texts in the inspector
With shapes, connectors or texts selected, and while the tool of one is active, the inspector SHALL
show the Markdown switch of `formatted-text` as two buttons, Markdown and Plain. With connectors selected
it SHALL also show the size of their texts. With shapes selected it SHALL also show the text alignment, left and centre, beside the
text size and the text fit. The value the objects share, or that of new objects, SHALL be
pressed, none when they differ. The quick bar SHALL show neither.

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
SHALL open the palette and the picker of `drawing-style`, without an opacity, and the board SHALL follow
the picker. On a dark colour the text SHALL be white, but not in the look Mermaid.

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
With a shape selected that has text, the inspector SHALL show the text colour above the text size: As the outline,
then white and five line colours side by side, and a button for all others. What the texts share SHALL be pressed,
nothing when they differ.

#### Scenario: Texts that differ
- **WHEN** a rectangle with white text and one whose text is as the outline are selected
- **THEN** no text colour is pressed, and picking As the outline makes both texts follow their outlines

### Requirement: Select connected in the inspector
When Select connected would add something to the selection, the inspector SHALL show a button for it, as
the More menu does (see `quick-bar`). See `selection` for what it adds.

#### Scenario: Select connected in the inspector
- **WHEN** an arrow goes from one rectangle to another, and the user selects the first and presses Select connected in the inspector
- **THEN** both rectangles and the arrow are selected, and the inspector no longer has the button

#### Scenario: Connected while selected
- **WHEN** a rectangle nothing is connected to is selected, and another person in the room draws an arrow from it to another rectangle
- **THEN** the inspector shows Select connected

### Requirement: Groups in the inspector
The inspector SHALL show the style settings of the selection, and those of the active tool for new objects, in
groups in this order: Shape (kinds, corners, Keep proportions), Fill, Outline or, for connectors and pen strokes,
Line (colour, width, style, route, heads, where stuck ends stop), Text (colour, size, font, width of texts, alignment, fit, Markdown or
plain, long lines of code) and Size (Keep proportions where the group Shape does not show). Only groups and settings that apply SHALL show.

#### Scenario: A shape's settings in groups
- **WHEN** the user selects a rectangle with text
- **THEN** the inspector shows the groups Shape, Fill, Outline and Text, with the text colour in Text and the corners and Keep proportions in Shape

#### Scenario: An arrow's settings in groups
- **WHEN** the user selects an arrow
- **THEN** the inspector shows Line with colour, width, style, route, start and end, and Text, which says that its colour is that of the line

#### Scenario: The groups of a tool
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows Shape, Fill, Outline and Text for new shapes, in this order

### Requirement: A colour for several groups
With shapes selected together with connectors or pen strokes, Outline and Line SHALL be one group, Outline and
line, whose colour and width are for both. The colour of text objects SHALL be in Text when nothing else selected
takes a line colour. Where it is in Outline or Line, and for the texts of connectors, Text SHALL say that their
colour is that of the outline or the line.

#### Scenario: A shape and an arrow together
- **WHEN** a rectangle and an arrow are selected and the user picks red under Outline and line, then dashed as the line's style
- **THEN** both are red, the arrow is dashed, and the rectangle's outline stays solid

### Requirement: Collapse a group
Every group SHALL be open at first. The heading of a group with several settings SHALL be a button that collapses
and opens it with a click, Enter or Space. A group with a single setting SHALL NOT collapse. A collapsed group SHALL
hide its settings and show its main values in the heading, such as the shape's icon or the outline's colour and
width, and all of them in words in the heading's tooltip.

#### Scenario: Read a collapsed group
- **WHEN** a red rectangle with a dashed outline 6 wide is selected and Outline is collapsed
- **THEN** its heading shows red and 6, and its tooltip says red, width 6 and dashed

#### Scenario: A group of one setting
- **WHEN** the user selects a rectangle
- **THEN** Fill has no button to collapse it, and its colours stay in sight when the other groups are collapsed

#### Scenario: Collapse with the keyboard
- **WHEN** a rectangle is selected, the heading of Outline has the keyboard focus and the user presses Enter
- **THEN** Outline is collapsed, and the rectangle's text does not open

### Requirement: Collapsed groups are kept
Which groups are collapsed SHALL hold for every selection and tool and SHALL be kept in the browser; others in the
room do not see it. Outline and line SHALL be collapsed when both Outline and Line are, and collapsing or opening it
SHALL do so for both.

#### Scenario: A collapsed group stays collapsed
- **WHEN** the user collapses Text with a rectangle selected, selects another rectangle and reloads the page
- **THEN** Text is collapsed for the other rectangle and after the reload, and the other groups are open

### Requirement: Collapse all groups
In the heading, beside what is selected or the active tool, one button SHALL collapse all groups, also those that do not show now,
such as Line while a shape is selected. Once every group in sight that can collapse is collapsed, the button SHALL
offer to expand all groups instead. Without a group in sight that can collapse there SHALL be no button.

#### Scenario: Collapse all and expand all
- **WHEN** a rectangle is selected, the user presses Collapse all and then selects an arrow
- **THEN** Line and Text of the arrow are collapsed, and Expand all opens them and the groups of the rectangle

#### Scenario: Collapse the last open group
- **WHEN** an arrow is selected and the user collapses Line and then Text
- **THEN** the button offers Expand all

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
SHALL be counted with its name, such as "3 sticky notes", and mixed ones as "5 objects", with each kind and its
number in the tooltip and for screen readers.

#### Scenario: One object
- **WHEN** the user selects a sticky note and then a rectangle
- **THEN** the heading says Sticky note and then Rectangle

#### Scenario: A line that gets a head
- **WHEN** a line without heads is selected and the user picks an arrow as its end
- **THEN** the heading changes from Line to Arrow

#### Scenario: Several of one kind
- **WHEN** the user selects three sticky notes
- **THEN** the heading says "3 sticky notes", and shows no ID

#### Scenario: Mixed objects
- **WHEN** the user selects a rectangle and two sticky notes
- **THEN** the heading says "3 objects", and its tooltip "2 sticky notes, 1 rectangle"

#### Scenario: A locked object is named too
- **WHEN** the user selects a locked sticky note
- **THEN** the heading says Sticky note, and that it is locked

### Requirement: The type of a diagram
A Mermaid diagram SHALL be named by its type, such as "Flowchart (Mermaid)", also for types the toolbar does not
offer, so that it is told apart from a drawing made of shapes. The type SHALL be read from the source after its
settings, directives and comments. Where it cannot be read, the name SHALL be "Mermaid diagram".

#### Scenario: A Mermaid diagram
- **WHEN** the user selects a sequence diagram whose source starts with settings and a comment, and then one whose type Mermaid does not know
- **THEN** the heading says "Sequence diagram (Mermaid)" and then "Mermaid diagram"

### Requirement: The short ID
For one selected object the heading SHALL show the first eight characters of its ID as a button that copies them,
also on a page that is no secure context. After that the button SHALL say Copied for a moment, and never for another
object. The tool for coding agents takes these characters as the object's name (see `room-agent`).

#### Scenario: Copy the ID
- **WHEN** one object is selected and the user clicks its ID
- **THEN** the clipboard holds the eight characters, the button says Copied, and keys still go to the board

#### Scenario: Another object after copying
- **WHEN** the user copies the ID of a rectangle and at once selects another one
- **THEN** the heading shows the ID of the other one, not Copied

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
With texts selected the inspector SHALL show the width they share in a number field in the group Text, below the font:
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
be kept as typed, and a number SHALL be dropped, so that the old value shows again. After both the selection SHALL stay,
and the next key SHALL go to the board, or to the mind map editor while it is open.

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
The inspector SHALL show a style setting when at least one selected object has it, whatever else is selected. A pick
SHALL change the objects that have the setting and leave the others as they are. Where those that have it differ,
the setting SHALL show that they do, with no value looking selected. "Colours of notes among other objects" has
the one exception.

#### Scenario: A note and a shape together
- **WHEN** a note in Sans with Markdown on and a rectangle with text in Serif with Markdown off are selected
- **THEN** the inspector shows the fonts and Markdown and Plain with none pressed, and the rectangle's kind, corners, fill, outline style and text settings, but no line colour, width or note colours; picking Mono sets both, and picking light blue as the fill only the rectangle

### Requirement: Colours of notes among other objects
With notes selected together with strokes, connectors, shapes or texts, the inspector SHALL leave out the line colour,
the width and the note colours, as the quick bar does. Beside diagrams, images and frames the note colours SHALL show.

#### Scenario: A note and an image together
- **WHEN** a note and an image are selected and the user picks Pink in the inspector
- **THEN** the note is pink and the image is unchanged, and the quick bar shows no colours

### Requirement: The colour of the other texts
Beside the text colour of shapes, Text SHALL say that the other selected texts and those of connectors have the colour
of the outline or the line. While the line colour is left out because of a note, it SHALL NOT say so.

#### Scenario: A loose text beside a shape with text
- **WHEN** a rectangle with text and a text are selected and the user picks white as the text colour
- **THEN** the text in the rectangle is white and the other text is unchanged, and the inspector says that other texts are as the outline
