# Spec Delta

## ADDED Requirements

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
Shadow, Shadow colour, Route, Start, End, Font, Layout and Format. The row for the line colour SHALL be called Outline for shapes alone, and Line when a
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
The popup of Fill SHALL have None, Plain, Linear and Radial at its top, that of an outline None and Plain. Text of shapes SHALL have As the outline and Own colour. The colours of lines, of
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
For shapes the popup of Layout SHALL show the alignment, left or centred, and the fit, Shrink, Grow or Overflow, with one sentence that says what the chosen fit does. For texts it SHALL show
their width. The tool of new shapes or texts SHALL have no such row.

#### Scenario: What a fit does
- **WHEN** a rectangle with a long sentence is selected, and the user opens Layout and picks Grow
- **THEN** the shape gets as tall as its text needs, the row says Centred, grows, and the popup says that the shape gets taller with its text

### Requirement: What stands below the rows
Actions on the selection, which are Align, Select connected and Tidy up, SHALL stand below the rows as buttons. So SHALL the fields of an image, a frame and a diagram and the colours of a mind map, each under a
heading. They SHALL work in the panel itself and open no popup, but for the colours of a mind map.

#### Scenario: Align without a popup
- **WHEN** two rectangles are selected
- **THEN** the buttons of Align are in the panel below the rows, and one click aligns the rectangles

#### Scenario: A frame alone
- **WHEN** one frame is selected
- **THEN** the inspector shows its position and size, no row for a style, and its name and grids

### Requirement: The colour of a text without its own
Where a selected text takes its colour from the row Outline or Line, as the text of a connector and a loose text beside a shape do, the popup of that row SHALL say that these texts have the colour too.
For texts alone the row SHALL be called Text.

#### Scenario: A loose text beside a shape with a text
- **WHEN** a rectangle with a text and a loose text are selected, and the user picks white in the popup of Text and red in that of Outline
- **THEN** the text in the rectangle is white, the loose text and the outline are red, and the popup of Outline says that other texts have its colour

## MODIFIED Requirements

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

### Requirement: Text colour in the inspector
With a shape selected that has a text, the inspector SHALL have a row Text for the colour of it. Its popup SHALL offer As the outline first, then the colours, white among the few. What the texts share SHALL look
selected, nothing when they differ.

#### Scenario: Texts that differ
- **WHEN** a rectangle with white text and one whose text is as the outline are selected
- **THEN** nothing looks selected in the popup of Text, and picking As the outline makes both texts follow their outlines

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

### Requirement: Text width in the inspector
With texts selected the inspector SHALL show the width they share in the row Layout and in a number field in its popup:
empty with the word "Auto" when they have none, with "Mixed" when they differ. A number typed there SHALL give all of
them that width, but not less than their text size, as one change. The quick bar SHALL NOT show it, and the text tool SHALL
NOT offer it for new texts.

#### Scenario: Type a width
- **WHEN** two texts without a width and a rectangle are selected and the user types 200 into the width of the text
- **THEN** both texts have a width of 200, the rectangle is unchanged, and Ctrl+Z takes the width from both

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

### Requirement: Colour and width without an outline
While all selected shapes have no outline, or new shapes would have none, and nothing else selected has a line, Outline SHALL say None and there SHALL be no row Stroke. When one of them has an outline, or another
selected object a line, Stroke SHALL show what those with a line share.

#### Scenario: The rows go and come back
- **WHEN** a filled rectangle is selected and the user picks None and then red in the popup of Outline
- **THEN** the row Stroke goes with the first pick and is back after the second, solid and as wide as before

#### Scenario: One of several has an outline
- **WHEN** a filled shape without an outline and a red one with an outline 6 wide are selected
- **THEN** Stroke says 6, and Outline says that the two differ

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

## REMOVED Requirements

### Requirement: Sections in the inspector
**Reason**: The choices no longer stand in the panel, so there is nothing to divide into sections or to fold away.

**Migration**: See "One row for each property" and "The order of the rows".

### Requirement: A colour for several sections
**Reason**: Outline, Line and Text are rows of their own.

**Migration**: See "The order of the rows" for the name of the shared row, and "The colour of a text without its own".

### Requirement: Collapse a section
**Reason**: The choices no longer stand in the panel, so there is nothing to divide into sections or to fold away.

**Migration**: A row says what the heading of a collapsed section said. See "Only what is set shows in a value".

### Requirement: Collapsed sections are kept
**Reason**: The choices no longer stand in the panel, so there is nothing to divide into sections or to fold away.

**Migration**: None. What the browser kept about collapsed sections is no longer read.

### Requirement: Collapse all sections
**Reason**: The choices no longer stand in the panel, so there is nothing to divide into sections or to fold away.

**Migration**: None.

### Requirement: Colours of notes among other objects
**Reason**: The colours were left out because one row of swatches could not say whose colour it meant. Paper and Outline or Line are separate rows now.

**Migration**: See "Settings of a mixed selection". The quick bar goes on leaving them out.

### Requirement: The colour of the other texts
**Reason**: There is no section Text that could say it.

**Migration**: See "The colour of a text without its own".
