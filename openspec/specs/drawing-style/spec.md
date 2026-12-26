# drawing-style Specification

## Purpose

The colour and width new objects are drawn with: a small fixed set to choose from, so that
sketches stay readable and choosing is quick.

## Requirements

### Requirement: Six colours
The colour popup of the inspector and the pen's tool option bar SHALL offer six colours side by side: black `#1e1e1e`, red `#e03131`, blue
`#1971c2`, green `#2f9e44`, orange `#f08c00` and grey `#868e96`, where they show line colours (see `inspector` and
"The tool option bar" in `tool-selection`), and all others behind a button (see "The palette").
Notes have their own (see `sticky-notes`). The selected colour SHALL look selected in each. Black SHALL be selected
when the page loads.

#### Scenario: Pick a colour
- **WHEN** the pen is active and the user opens Line in the inspector and clicks the red colour
- **THEN** red is the selected colour, and the next object is drawn in red

#### Scenario: Only notes selected
- **WHEN** the Select tool is active and two notes are selected
- **THEN** the inspector shows the row Paper, and the quick bar the note colours

#### Scenario: A colour from the pen's tool option bar
- **WHEN** the pen is active and the user clicks blue in the tool option bar
- **THEN** blue looks selected in the bar, the inspector says `#1971c2`, and the next stroke is blue

### Requirement: Line widths
The inspector, the quick bar and the tool option bars of the pen and the highlighter SHALL offer the width where they show line colours for more than texts:
ten stops, 1, 1.5, 2, 3, 4, 6, 8, 12, 16 and 24 canvas units, and any width from 0.5 to 50 in steps
of 0.1. 3 SHALL be the width when the page loads. The highlighter has widths of its own (see "Widths for marks" in `highlighter`).
Texts, notes, diagrams and images have no width.

#### Scenario: Pick a width
- **WHEN** the line tool is active, the user picks 6 in the inspector and draws a line
- **THEN** the line is 6 canvas units wide

#### Scenario: A width from the pen's tool option bar
- **WHEN** the pen is active, the user types 1.5 into the width of the tool option bar and draws a stroke
- **THEN** the stroke is 1.5 canvas units wide, and the inspector shows 1.5

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool and the highlighter, and the selected fill and outline style to every shape drawn after
they were chosen. They SHALL NOT change objects already on the board, except selected ones (see
"Style applies to the selection"), and SHALL stay selected when the user switches tools, also
through the note tool and back.

#### Scenario: Change colour after drawing
- **WHEN** the tool selection lock is on (`tool-selection`), the user draws a rectangle in black and then picks blue
- **THEN** the rectangle stays black, and the next object is blue

#### Scenario: Switch tools
- **WHEN** the user picks green with the pen and then switches to the shape tool with the ellipse
- **THEN** green is still selected and the ellipse is drawn in green

#### Scenario: Fill stays for the next shape
- **WHEN** the user picks light green, draws a diamond, presses `P`, then `O`, and draws an ellipse
- **THEN** both shapes are filled light green

### Requirement: Style applies to the selection
Picking a style while objects are selected SHALL change the selected objects and become the
style for new objects, as far as they take it over (see "What new objects take over"). A line colour SHALL change every selected object but notes, Mermaid
diagrams and images, which keep their look, and a note colour every selected note. A width SHALL
change the selected strokes, connectors and shapes, a text size the texts and the text of shapes and
connectors, a fill or outline style the shapes.

#### Scenario: Recolour a selection
- **WHEN** a black rectangle and a black stroke are selected and the user picks red
- **THEN** both are red, and the next object drawn is red

#### Scenario: Thicker lines
- **WHEN** a line 1.5 wide and a text of size 24 are selected and the user picks 6
- **THEN** the line is 6 units wide and the text is still size 24

#### Scenario: A diagram in the selection
- **WHEN** a black rectangle and a Mermaid diagram are selected and the user picks red and 6
- **THEN** the rectangle is red and 6 wide, and the diagram looks as before

#### Scenario: Recolour a mixed selection
- **WHEN** a rectangle and an image are selected and the user picks red
- **THEN** the rectangle is red and the image is unchanged

#### Scenario: Fill a selection
- **WHEN** a rectangle, a cylinder and a stroke are selected and the user picks light orange and dotted
- **THEN** the rectangle and the cylinder are filled light orange with dotted outlines, and the stroke is unchanged

#### Scenario: A shape's text takes the colour
- **WHEN** a black rectangle holding "API" is selected and the user picks blue
- **THEN** the outline and the text "API" are blue

### Requirement: Fill colours
The inspector's popup of Fill SHALL offer None for no fill and six light fills side by side: white
`#ffffff`, light grey `#f1f3f5`, light red `#ffe3e3`, light blue `#d0ebff`, light green `#d3f9d8` and light orange
`#ffe8cc`, and all others behind a button (see "The palette"). The selected fill SHALL look selected. No fill SHALL
be selected when the page loads.

#### Scenario: Pick a fill
- **WHEN** the shape tool is active and the user opens Fill in the inspector, clicks light blue and draws a rectangle
- **THEN** the rectangle is filled light blue

#### Scenario: A fill from elsewhere
- **WHEN** the user opens a file with a rectangle whose fill is `#1971c240` and selects it
- **THEN** the rectangle is filled a transparent blue, none of the six fills looks selected, and the inspector says `#1971c240`

### Requirement: Outline styles
The inspector's popup of Stroke SHALL offer these outline
styles for shapes: solid, dashed and dotted. That a shape has no outline is chosen with its colour (see "None as the colour of an outline" in `inspector`). Dashes and dots SHALL scale with the shape's width. The
selected style SHALL look selected. Solid SHALL be selected when the page loads. Strokes SHALL
stay solid; connectors have line styles of their own (see "Connector line styles" in
`connectors`).

#### Scenario: Dashed ellipse
- **WHEN** the shape tool with the ellipse is active, the user picks dashed and draws an ellipse
- **THEN** the ellipse's outline is dashed

### Requirement: Connector style
A connector's start head, end head, line style and route SHALL be its connector style. Picking
one in the inspector, or a head or the route in the quick bar, SHALL change the selected connectors
and no other object, and SHALL become the style of new connectors, the heads until Line or Arrow is chosen (see `shape-tools`). With nothing
selected and the connector tool active, a pick SHALL change only the style of new connectors.
A new connector SHALL be solid and straight when the page loads.

#### Scenario: Heads for the selection
- **WHEN** an arrow and a rectangle are selected and the user picks the filled circle as start head
- **THEN** the arrow has a filled circle at its start, the rectangle is unchanged, and after `A` the next connector drawn has no head at its start again

#### Scenario: Style for new connectors
- **WHEN** nothing is selected, the connector tool is active, and the user picks elbow and dashed in the inspector and draws a connector
- **THEN** the new connector is a dashed elbow

### Requirement: Text size
Text SHALL take the selected colour and a size of its own: 16, 24, 36, 64 or 96 canvas units, or any other from 4
to 400 in steps of 0.1 (see "The text size control"), chosen in the inspector, and for texts in the quick
bar (see "Style in the quick bar" in `quick-bar`). 24 SHALL be selected for the text tool when the page loads. The width SHALL NOT change texts.

#### Scenario: Large text
- **WHEN** the width is 1.5, the user picks 36 for the text tool and writes a text
- **THEN** the text is 36 canvas units high

#### Scenario: A heading
- **WHEN** the user picks 96 for the text tool and writes two texts
- **THEN** both are 96 canvas units high

#### Scenario: Text size in the quick bar
- **WHEN** one text of size 24 is selected and the user picks 16 in the quick bar's Text size, then types 50 there
- **THEN** the text is size 16, then 50, and the control stays open until Escape

### Requirement: The width control
The width SHALL be a track with the stops, thin on the left and thick on the right, with a knob on the
width, and a field with the exact width, kept within the limits. A click or a drag SHALL pick the nearest stop. Over the
track the wheel SHALL go one stop and not move the board; so SHALL the arrow keys while it has the focus. With Shift these
SHALL go two stops, and a drag SHALL pick only every second one or the last. A width between two stops SHALL put the knob
between them.

#### Scenario: Click a stop
- **WHEN** a rectangle 3 wide is selected and the user clicks the last stop of the track
- **THEN** the rectangle is 24 wide

#### Scenario: Drag with Shift
- **WHEN** a rectangle is selected and the user drags the knob to the stop 6, presses Shift, and drags on to the last stop and back to the stop 2
- **THEN** the width is 6, then 8, then 24 and at last 2

#### Scenario: The wheel
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up twice over the track
- **THEN** the rectangle is 6 wide and the board did not zoom

#### Scenario: The wheel with Shift
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up once with Shift over the track
- **THEN** the rectangle is 6 wide

#### Scenario: Keys
- **WHEN** the track has the focus with 3, and the user presses the right arrow and then Ctrl and the left arrow
- **THEN** the width is 3.9

#### Scenario: Type a width
- **WHEN** a rectangle is selected and the user types 5 into the width's field and presses Enter, then 80
- **THEN** the rectangle is 5 wide with the knob between 4 and 6, then 50 wide

### Requirement: A width is one change
While the track is dragged, the objects SHALL show the width. One drag, one burst of the wheel or
of keys, and one typed width SHALL each be one change in the history. With objects of different
widths, the control SHALL show no knob and an empty field, and a width picked SHALL go to all.

#### Scenario: One drag, one step
- **WHEN** a rectangle 3 wide is selected, the user drags the knob over four stops and presses Ctrl+Z
- **THEN** the rectangle showed each stop while the knob passed it, and is 3 wide again after Ctrl+Z

#### Scenario: Different widths
- **WHEN** a line 1.5 wide and a rectangle 6 wide are selected
- **THEN** the width shows no knob and an empty field, and picking 4 makes both 4 wide

### Requirement: Any colour
Lines, outlines, texts, fills and notes SHALL take any colour, with or without transparency, written as
`#rrggbb` or `#rrggbbaa`. An object SHALL hold its colour itself, so that nothing chosen later changes it.
Anything else in place of a colour SHALL be refused.

#### Scenario: A colour of one's own
- **WHEN** a rectangle is selected, the user opens Outline in the inspector and types `#7048e8` into Hex
- **THEN** the rectangle's outline is `#7048e8`, and the next shape drawn has the same colour

#### Scenario: Any colour for anything
- **WHEN** a rectangle is selected and the user picks Note pink as its line colour and Red as its fill
- **THEN** the outline is `#fcc2d7` and the fill `#e03131`

### Requirement: The palette
Outside the inspector, where one colour is chosen from a few side by side, a button after them SHALL open all others; the colour buttons
of the quick bar SHALL open the same. It SHALL be a small panel with rows of six: strong colours, light ones, those of
notes and those added to the board, then the colours used last, Custom… and Edit palette…, and for a fill No fill. A
click on a colour SHALL pick it and close the panel. The colour in use SHALL look selected.

#### Scenario: One click picks
- **WHEN** a rectangle is selected and the user opens Line colour in the quick bar and clicks Note purple
- **THEN** the panel closes and the rectangle is `#d0bfff`

#### Scenario: A colour that is not in the palette
- **WHEN** a line in `#7048e8` is selected and the user opens Line colour in its quick bar
- **THEN** no colour of the palette looks selected, and the panel shows `#7048e8` as the current colour, which opens the picker with its values

### Requirement: The colour picker
Custom… SHALL open the picker in place of the palette, with a way back; the inspector's colour popup has it below the colours. It SHALL have a wheel for hue and
saturation, a slider for the brightness, one for the opacity, and fields for hex and the opacity in
percent, outside the inspector also for RGB and HSL. All SHALL follow each other. Arrow keys SHALL move the wheel and the sliders while they have the focus,
with Shift ten steps (see "Shift and Ctrl change a step" in `keyboard-shortcuts`).

#### Scenario: The fields follow the wheel
- **WHEN** the picker of the quick bar is open and the user clicks the right edge of the wheel's middle
- **THEN** the HSL field shows a hue of 90, and hex and RGB show the same colour

#### Scenario: Values from elsewhere
- **WHEN** the user types `rgb(112, 72, 232)` into Hex, then `#7ae`, in the quick bar's picker or in the inspector
- **THEN** the colour is `#7048e8`, then `#77aaee`

#### Scenario: No colour
- **WHEN** the user types `purple` into Hex and leaves the field
- **THEN** the colour stays, and Hex shows it again

#### Scenario: Copy the hex value
- **WHEN** the picker shows `#7048e8` and the user clicks Copy the hex value
- **THEN** the clipboard holds `#7048e8`, also on a page opened at a network address

#### Scenario: The keyboard
- **WHEN** the brightness of the picker has the focus at 91 percent and the user presses Shift and the left arrow
- **THEN** the brightness is 81 percent

### Requirement: A picked colour is one change
While the picker of the quick bar or of a tool option bar is open, the objects SHALL show its colour. Closing it, by Escape, by a press elsewhere or by a
key for the board, SHALL make the last colour one change in the history, before that press or key does what it
does. Ctrl+Z while the picker shows a colour SHALL take it back and close the picker. In the inspector each colour is a change when it is let go (see "Changes in a popup of the inspector" in `inspector`).

#### Scenario: Several colours tried
- **WHEN** the user drags over the wheel in the quick bar's picker for a selected black rectangle, presses Escape and then Ctrl+Z
- **THEN** the rectangle showed each colour, had the last one after Escape, and is black after Ctrl+Z

#### Scenario: Taken back in the picker
- **WHEN** the user drags over the wheel in the quick bar's picker for a selected black rectangle and presses Ctrl+Z
- **THEN** the picker is closed, the rectangle is black, and there is nothing of it to redo

#### Scenario: On to another object
- **WHEN** the user picks a colour in the quick bar's picker for one of two rectangles and clicks the other one
- **THEN** the first has the colour, and the other one is selected and as before

### Requirement: Opacity of a colour
Each colour SHALL have an opacity of its own, so that a see-through fill can have a solid outline. The picker
SHALL show it apart from the hex value, in percent. Picking another colour from the palette or a row SHALL keep
it, unless it is 0. A swatch of a see-through colour SHALL show that it is one.

#### Scenario: See-through fill, solid outline
- **WHEN** a red rectangle filled light blue is selected and the user sets the opacity of its fill to 50 in the picker
- **THEN** what lies below shows through the fill, and the outline is solid red

#### Scenario: The opacity stays
- **WHEN** a line's red has an opacity of 50 percent and the user picks Blue
- **THEN** the line is blue at 50 percent

### Requirement: See-through lines
Where the parts of one object in a see-through colour lie over each other, such as an arrow's head and line or a
text and its outline, the colour SHALL be as light as anywhere else in it. So SHALL a line that crosses itself.

#### Scenario: Head and line of an arrow
- **WHEN** a thick arrow with a triangle as head is `#1971c2` at 50 percent
- **THEN** its line, its head and the place where they meet have the same colour

### Requirement: Recently used colours
The palette and the inspector's colour popup SHALL show the last twelve colours of the picker that the palette does not have, the last one first.
They SHALL be each person's own, kept in the browser and not in the document. A click SHALL pick one with the
opacity it had. A colour the palette has SHALL NOT show there, whatever its opacity. Of the colours tried in one
opening of the inspector's popup only the last SHALL count.

#### Scenario: Use a colour again
- **WHEN** the user gave a rectangle `#7048e8` in the picker, reloads the page and opens Fill in the inspector for an ellipse
- **THEN** `#7048e8` is under Recently used, and one click fills the ellipse with it

#### Scenario: A see-through colour of the palette
- **WHEN** `#7048e8` at 50 percent is under Recently used, the user adds `#7048e8` to the palette, and later takes it out again
- **THEN** it is not under Recently used while the palette has `#7048e8`, also after the palette was closed, and is there again afterwards

#### Scenario: Several colours tried in the inspector
- **WHEN** the user drags over the wheel three times in the inspector's popup of Outline, closes it and opens Fill
- **THEN** only the last of the three colours is under Recently used

### Requirement: The loupe
The colour picker SHALL have a loupe that takes a colour from the board as it is seen, pictures and see-through
objects included, but not the selection border and handles. Over the board it SHALL show the pixels around the
pointer enlarged and the hex value of the middle one; a click SHALL take that colour into the picker, which keeps its
opacity and stays open. Over a control it SHALL show nothing, and a click SHALL only end it. The wheel SHALL still
move and zoom the board.

#### Scenario: A colour from a picture
- **WHEN** a picture on the board is `#336699` at one place, and the user opens the picker for a rectangle's fill, picks the loupe and clicks that place
- **THEN** the picker shows `#336699`, and the rectangle has that fill once the picker is closed

#### Scenario: The glass shows the value
- **WHEN** the loupe is on and the pointer is over a note in `#ffec99`
- **THEN** the glass beside the pointer shows `#ffec99`

#### Scenario: The opacity stays
- **WHEN** the picker shows a colour with an opacity of 50 percent and the user takes `#ffec99` from a note
- **THEN** the picker shows `#ffec99` with an opacity of 50 percent

#### Scenario: Leave the loupe
- **WHEN** the loupe is on and the user presses Escape
- **THEN** the loupe is gone, and the picker is still open with the colour it had

### Requirement: The palette of the board
Each board SHALL have one palette, the same for everybody, and a new board SHALL have malzeit's eighteen colours.
It SHALL be kept with the board in the browser. In a room a change SHALL show for everyone, and when two people
change different colours at once, both changes SHALL hold. No change of the palette SHALL change an object: each
keeps the colour it has.

#### Scenario: Everybody's palette
- **WHEN** Anna and Stefan are in a room, Anna adds `#7048e8` as "Brand", and Stefan opens Line colour in the quick bar
- **THEN** Stefan's palette has Brand, and one click gives his rectangle `#7048e8`

#### Scenario: Two people add a colour
- **WHEN** Anna adds `#7048e8` and Stefan `#0ca678` at the same moment
- **THEN** both palettes have both colours, in the same order

#### Scenario: A new board starts anew
- **WHEN** the palette has Brand and the user starts a new board
- **THEN** the palette has malzeit's eighteen colours and no others

### Requirement: Add a colour to the palette
"+" in the picker SHALL put its colour into the board's palette, without its opacity, after those added before,
under the name typed beside it or, without one, its hex value. The picker SHALL stay open. For a colour that is in
the palette it SHALL say so, with its name. A board SHALL take 48 colours besides malzeit's.

#### Scenario: A colour with a name
- **WHEN** the user types `#7048e8` into Hex and "Brand" as its name in the palette, and presses Enter
- **THEN** the picker says that the palette has Brand, and the palette shows it in a row of its own

#### Scenario: A colour without a name
- **WHEN** the user picks `#7048e8` at 50 percent in the picker and clicks "+"
- **THEN** the palette has `#7048e8` under its hex value, and it is no longer under Recently used

### Requirement: Edit the palette
Edit palette… SHALL list the board's colours in place of the palette, each with its name in a field and a button
that takes it out. A name SHALL be taken when its field is left, by Enter, or when the panel closes; an empty one
SHALL give back malzeit's name or the hex value. When one of malzeit's colours is taken out or has another name, a
button SHALL bring them all back as they were and leave the added ones.

#### Scenario: Another name
- **WHEN** the user gives Red the name "Late" in Edit palette… and clicks elsewhere on the page
- **THEN** the palette and the tooltips call the colour Late

#### Scenario: Taken out
- **WHEN** a red rectangle is on the board and the user takes Red out of the palette
- **THEN** the palette has no Red, and the rectangle is red as before

#### Scenario: malzeit's colours again
- **WHEN** the palette has Brand but not Red, and the user clicks Bring back malzeit's colours
- **THEN** the palette has Red in its old place, and Brand

### Requirement: The few follow the palette
The colours offered side by side for lines, fills, notes and grids SHALL be the ones malzeit offers there that are
in the board's palette, under their names in it. In the places of those taken out SHALL stand the first ones added
to the board.

#### Scenario: A colour of the board in reach
- **WHEN** the user adds `#7048e8` as "Brand" and takes Red out of the palette
- **THEN** the line colours in the inspector's popup of Outline are black, blue, green, orange, grey and Brand

### Requirement: The text size control
The text size SHALL be five buttons, 16, 24, 36, 64 and 96, and a field with the exact size, which comes first in the inspector (see "The popup of Font" in `inspector`). A typed size SHALL be
kept between 4 and 400, also when a press elsewhere ends the typing, and go to the texts it was typed for. A size
picked or typed SHALL be one change in the history.

#### Scenario: Type a text size
- **WHEN** a text is selected and the user types 48 into the field and presses Enter, then 1000
- **THEN** the text is size 48 with no button selected, then size 400

### Requirement: The text size in use
The field, and the button in the quick bar, SHALL show the size the selected texts share, rounded to a tenth, and
that size's button SHALL look selected if it has one. A size from the handles or a file SHALL show even outside the
limits and stay until another is picked. For different sizes the field SHALL be empty and no button look selected;
a size picked SHALL go to all.

#### Scenario: A size from the handles
- **WHEN** the user makes a text of size 24 larger by its handles
- **THEN** the field shows its new size and no button looks selected

#### Scenario: Texts of different sizes
- **WHEN** a text of size 24, a rectangle with text and an arrow, whose text has size 16, are selected
- **THEN** the field is empty and no button looks selected, and typing 40 gives all three the size 40

### Requirement: Fonts
Notes, shapes, connectors and texts SHALL be set in one of four fonts malzeit brings along: Sans, Serif, Mono or
Handwritten. A new object SHALL have Sans, or the font picked last, however it is made. Picking a font SHALL set
the selected objects in it, as one change. A sign a font does not have SHALL come from Sans, and from the system
when that has none either. An object without a font SHALL stay in the system's. Diagrams and the names of frames
SHALL have no font.

#### Scenario: New text in Sans
- **WHEN** the user makes a text, a note, a shape and an arrow in a browser that has just opened malzeit
- **THEN** all four have the font Sans

#### Scenario: Pick a font
- **WHEN** the user picks Handwritten for a text and then writes another text
- **THEN** both are in the handwritten font, and one undo after the pick gives the first its font back

#### Scenario: A board from before the fonts
- **WHEN** the user opens a file whose text has no font
- **THEN** the text shows in the system's font, as wide as before

### Requirement: A font is shown before it is picked
While the pointer is on a font in the control, the selected objects SHALL show in it, and SHALL show in their own
again when it leaves. This SHALL be seen in this browser only, SHALL NOT be a change of the board, and the control
SHALL go on telling the font the objects have.

#### Scenario: Point at a font
- **WHEN** a text in Sans is selected and the user moves the pointer onto Mono and away again
- **THEN** the text shows in Mono and then in Sans, and there is no step to undo for it

#### Scenario: Point at a font in a room
- **WHEN** Anna points at Mono for a text and then picks it
- **THEN** Ben sees the text in Mono only once Anna has picked it

### Requirement: Fonts come before the layout
The page SHALL load the fonts from its own server before it lays out the board. When they take more than three
seconds, the board SHALL show without them, and be measured again once they are there. Until then a shape that
grows with its text SHALL keep its height, and afterwards SHALL be as tall as the text needs.

#### Scenario: Fonts that come late
- **WHEN** the fonts take longer than three seconds and a text in Mono is on the board
- **THEN** the board shows, and the text's frame has the width of the text in Mono once the fonts are there

#### Scenario: A growing shape waits for the fonts
- **WHEN** the user picks Mono for a growing shape while the fonts are not there
- **THEN** its height stays, and is that of the text in Mono once they are there

### Requirement: What new objects take over
New objects SHALL, but for "What goes by another object", take over the last pick of each of these: the line colour, the colour of notes, the width, the
fill, the outline style, the kind of shape, a connector's line style and route, its heads until Line or Arrow sets
them (see `shape-tools`), the font, Markdown or Plain (see `formatted-text`) and the text size (see "A text size for
each kind"). A pick for a tool, for selected objects or in a pinned quick bar SHALL count.

#### Scenario: Picks for the next shape
- **WHEN** a rectangle is selected, the user picks red, dashed, a light blue fill and Serif for it and draws another rectangle
- **THEN** the other one is red and dashed, filled light blue, with the font Serif

### Requirement: What stays with an object
New objects SHALL NOT take over the corners, the text colour, the text alignment, the text fit, the width of a
text, how long lines of code show, where a stuck end stops and Keep proportions. Copies SHALL have all of these from
what they copy.

#### Scenario: Not for new objects
- **WHEN** a rectangle is selected, the user picks left, Grow, the corner radius 16 and Keep proportions for it and draws another rectangle
- **THEN** the other one has sharp corners, centred text that shrinks, and does not keep its proportions

### Requirement: A text size for each kind
The text size SHALL be remembered separately for texts, for shapes and for connectors: a size picked for one kind
SHALL go to the next object of that kind and leave the others as they are. With several kinds selected, a picked size
SHALL be remembered for each of them. Until one is picked, new texts and shapes SHALL have 24 and new connectors 16.
Recognized shapes, and a shape added at the end of an arrow from a note, SHALL have the size of new ones too.

#### Scenario: A size for the next shape
- **WHEN** a rectangle is selected and the user picks the text size 36, draws another rectangle, and then takes the text tool
- **THEN** the other rectangle has the text size 36, and the inspector shows 24 for new texts

#### Scenario: A size for the next connector
- **WHEN** the connector tool is active and the user picks the text size 24 and draws two arrows
- **THEN** both have the text size 24, and the next text and the next shape have the sizes they had

#### Scenario: A size for several kinds
- **WHEN** a rectangle and an arrow are selected and the user picks the text size 36
- **THEN** the inspector shows 36 for the shape tool and for the connector tool, and 24 for the text tool

#### Scenario: A size for a recognized box
- **WHEN** the text size 36 was picked for the shape tool and the pen draws a rough box that becomes a rectangle
- **THEN** the rectangle has the text size 36

### Requirement: What goes by another object
A connector drawn from a connect dot and what is added at its end SHALL look as `connect-from-dots` says, recognized shapes as
`shape-recognition` says, and strokes of the highlighter as `highlighter` says, whatever was picked last.

#### Scenario: An arrow from a connect dot after a pick
- **WHEN** the last arrow drawn is black, and the user picks red for a rectangle and drags an arrow from its right connect dot
- **THEN** the new arrow is black, and an arrow drawn with the connector tool afterwards is red

### Requirement: No outline
A shape of any kind SHALL be able to have no outline. It then SHALL show its fill and its text alone, without the lines
inside its form, such as the front of a cylinder's top. It SHALL keep the colour and the width for when an outline comes
back, and a text in the outline's colour SHALL keep that colour.

#### Scenario: A coloured area without an outline
- **WHEN** a light blue rectangle with a red outline and the text "Rack" is selected and the user picks None
- **THEN** no line is drawn around it, the fill is as before and "Rack" is still red

#### Scenario: The outline comes back
- **WHEN** a filled shape with a red outline 6 wide gets None and then Plain in the popup of Outline
- **THEN** its outline is red and 6 wide again

### Requirement: When None is offered
None SHALL be possible as an outline while one of the selected shapes has a fill or a text, and for new shapes while a fill is chosen.
Otherwise it SHALL show and not be pickable (see "None as the colour of an outline" in `inspector`). Picking it SHALL leave shapes with neither as they are.

#### Scenario: Nothing else to be seen
- **WHEN** a rectangle without fill and text is selected
- **THEN** None cannot be picked

#### Scenario: Several shapes with None
- **WHEN** a filled rectangle and an empty one are selected and the user picks None
- **THEN** the filled one has no outline, and the empty one keeps its own

### Requirement: No shape vanishes
A shape that has None but neither fill nor text SHALL look and behave as with a solid outline, until it gets one of them.

#### Scenario: The fill goes
- **WHEN** a filled rectangle without an outline and without a text is selected and the user picks No fill
- **THEN** it has a solid outline in its colour and width, and with a new fill it has none again

#### Scenario: Two people take away one half each
- **WHEN** Stefan picks None for a filled rectangle while Anna takes its fill away
- **THEN** both see the rectangle with a solid outline

### Requirement: No outline for new shapes
None SHALL be taken over by new shapes that start with a fill. One that starts without a fill SHALL have a solid outline,
also once a text is written into it.

#### Scenario: The next bar of a meter
- **WHEN** the user draws a shape with a light green fill, picks None for it and draws another one
- **THEN** the other one is light green without an outline

#### Scenario: A new shape without a fill
- **WHEN** None was picked last, and the user picks No fill for the shape tool, draws a rectangle and writes into it
- **THEN** the rectangle has a solid outline before and after

### Requirement: Fine widths with Ctrl
With Ctrl held, a click, a drag, the wheel and the arrow keys on the width control's track SHALL go in steps of 0.1 (see "Shift and Ctrl
change a step" in `keyboard-shortcuts`). Ctrl with the wheel over the control SHALL zoom neither the page nor the board. The track's
tooltip SHALL say what Shift and Ctrl do.

#### Scenario: Drag with Ctrl
- **WHEN** a rectangle is selected and the user drags the knob with Ctrl held to between the stops 3 and 4
- **THEN** the rectangle's width lies between 3 and 4, in tenths

#### Scenario: The wheel with Ctrl
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel down once with Ctrl over the track, and once over the field beside it
- **THEN** the rectangle is 2.9 wide, and neither the page nor the board zoomed

#### Scenario: The hint names the keys
- **WHEN** the user rests the pointer on the track
- **THEN** its tooltip says that Shift goes two stops at a time and Ctrl in steps of 0.1

### Requirement: Flat ends
Arcs and connectors SHALL be able to end flat instead of round, both ends alike. It SHALL show at the ends of an arc without a fill and at
the ends of a connector without a head, and on their dashes. Dots SHALL stay round, and heads SHALL look as before. Round SHALL be the
default. What was picked last SHALL go to new arcs and connectors. Pen strokes SHALL stay round.

#### Scenario: A scale with flat ends
- **WHEN** a wide line is selected and the user picks Flat
- **THEN** the line stops at its end points instead of half its width behind them

#### Scenario: Flat dashes
- **WHEN** a dashed line with flat ends is made dotted
- **THEN** its dashes were flat, and its dots are round

#### Scenario: The next line ends flat too
- **WHEN** the user picks Flat for an arc and draws a line
- **THEN** the line has flat ends

### Requirement: No None for an open arc
None as an outline SHALL NOT be pickable for an arc without a fill, also when it has a text. An arc that has None and loses its fill SHALL have a solid
outline.

#### Scenario: A gauge with its value
- **WHEN** an arc without a fill and with the text "42 %" is selected
- **THEN** None cannot be picked, and with a fill it can

### Requirement: Weights
Texts and the text in shapes SHALL have one of three weights: Regular, Medium or Semibold, a step each on the way to bold. A
pick SHALL set the selected texts and shapes in it as one change. In the system's font a weight it lacks SHALL show as
the nearest it has. Notes, connectors and diagrams SHALL have no weight.

#### Scenario: Pick a weight
- **WHEN** the user picks Semibold for a text and a note selected together, and then undoes it
- **THEN** the text is set in semibold and wider than before, the note is unchanged, and the undo makes the text regular again

### Requirement: Letter spacing
Texts and the text in shapes SHALL have a letter spacing from -5% to 50% of the text size, 0 at first. It SHALL lie
between the letters and not after the last one of a line, so that a centred line stays in the middle. Lines SHALL wrap,
shrink and make a shape grow by their spaced width, and the field while writing SHALL break them at the same places.
Notes, connectors and diagrams SHALL have none.

#### Scenario: Space a title
- **WHEN** a text "TITLE" of size 24 gets a letter spacing of 50%
- **THEN** it is wider by four times 12, and twice as wide in all when its size is doubled

#### Scenario: A spaced text in the middle
- **WHEN** a shape has a centred text with a letter spacing of 50%
- **THEN** the text has as much room on its left as on its right, on the board and in the field while writing

#### Scenario: Spaced text needs more room
- **WHEN** a shape that shrinks its text, one that grows with it and a text with a width get a letter spacing of 30%
- **THEN** the first text is smaller, the second shape is taller, and the third text has more lines

#### Scenario: Write in a spaced text
- **WHEN** the user opens a text with a width and a letter spacing of 20%
- **THEN** the field has the same letter spacing and as many lines as the board shows

### Requirement: Letter spacing and joined scripts
A text with a letter of a script that joins its letters, such as Arabic, SHALL show without letter spacing. It SHALL keep
the value, and show with it once no such letter is in it.

#### Scenario: Arabic stays joined
- **WHEN** an Arabic text and a Latin one get a letter spacing of 30%
- **THEN** the Arabic one is as wide as before and the Latin one is wider

### Requirement: Letter spacing in older browsers
A browser that cannot space letters on a canvas, as Safari before 18.4 and Firefox before 115, SHALL show every text without
letter spacing, on the board, in the field and in exports. The objects SHALL keep their values, and nothing else SHALL change.

#### Scenario: A browser without letter spacing
- **WHEN** a board with a spaced text opens in a browser whose canvas has no letter spacing
- **THEN** the text shows as wide as without it, can be written in, and still has its letter spacing in a saved file

### Requirement: Weight and letter spacing of new objects
New texts and shapes SHALL take over the weight and the letter spacing picked last for a text, a shape or one of their
tools. New notes and connectors SHALL have neither.

#### Scenario: The next title
- **WHEN** the user picks Medium and a letter spacing of 10% for a text and then makes a text, a shape and an arrow
- **THEN** the text and the shape are medium with a letter spacing of 10%, and the arrow has neither

### Requirement: New objects are not faded
New objects SHALL have an opacity of 100%, whatever was set last, also a shape or note added from a dot of a faded one.

#### Scenario: The next object shows in full
- **WHEN** a rectangle is selected, the user sets its opacity to 40% and draws another one
- **THEN** the other one has 100%

### Requirement: Shadows of new shapes
New shapes SHALL take over the last shadow picked for shapes or the shape tool. One picked for images alone SHALL NOT go to new shapes, and new images SHALL have none.

#### Scenario: The next shape is raised
- **WHEN** the user picks Raised for a selected shape and draws another one
- **THEN** the other one is raised too

#### Scenario: Not from an image
- **WHEN** the user picks Raised for a selected image and draws a shape
- **THEN** the shape has no shadow

### Requirement: Gradient as a fill
The fill of a shape of any kind SHALL be plain or a gradient from its colour to a second one: a linear one along a line, or a radial one from a
centre outwards. Before the first and after the second colour it SHALL go on in that colour. Both can be any colour with any opacity. The gradient
SHALL keep its place in the shape's box when the shape is resized, and turn with the shape.

#### Scenario: The gradient follows the box
- **WHEN** a rectangle with a gradient from top to bottom is made half as high
- **THEN** the gradient still goes from its top to its bottom

#### Scenario: A turned gradient
- **WHEN** a shape that is light at the top is turned by 90° clockwise
- **THEN** it is light on the right

### Requirement: How a gradient starts
A new linear gradient SHALL go from top to bottom, and a new radial one from the middle to the edges, to a clearly darker tone of the first
colour, or a lighter one where the first is nearly black. A shape without a fill SHALL get one with the gradient. From one kind to the other
both colours SHALL stay.

#### Scenario: From plain to linear
- **WHEN** a rectangle with a light blue fill is selected and the user picks Linear
- **THEN** it is light blue at the top and darker towards the bottom, and alike from left to right

#### Scenario: From the middle to the edges
- **WHEN** the user picks Radial for a shape with a linear gradient
- **THEN** the first colour is in the middle, the second at the edges, and both are those from before

### Requirement: Gradients of new shapes
New shapes SHALL take over the last picked fill together with its gradient.

#### Scenario: The next shape has the gradient
- **WHEN** the user picks a second colour for a selected shape with a gradient and draws another shape
- **THEN** the other one has the same fill and gradient

### Requirement: Steps beyond the stops
A step of the wheel or the arrow keys from a width beyond the first or last stop SHALL go back to that stop, and one further away SHALL
change nothing.

#### Scenario: A step beyond the stops
- **WHEN** a rectangle 40 wide is selected and the user presses the right arrow on the track, and later the left one
- **THEN** the width stays 40, and then is 24

### Requirement: Swap heads
Swap heads SHALL give the start of each connector it is used on the head of its end, and the end that of its start,
as one change for all of them. The ends and what they stick to, the route with its control points and pulled segments,
the line style and the texts SHALL stay. The style of new connectors SHALL stay as well. Locked connectors SHALL stay as they
are (see `arranging`).

#### Scenario: An arrow points the other way
- **WHEN** a dashed curved arrow with a text at its start sticks to a rectangle with its end, and the user swaps its heads
- **THEN** its open arrow is at its start and its end has no head, and its ends, curve, dashes and text are as before

#### Scenario: The next arrow
- **WHEN** the user swaps the heads of an arrow and then draws a connector with the connector tool, without choosing Line or Arrow again
- **THEN** the new connector has no head at its start and an open arrow at its end

### Requirement: A style picked for frames
A line colour, a width, a line style and a fill picked in the inspector SHALL change selected frames as they change shapes; the quick bar
SHALL change frames only when nothing else is selected. A style picked while only frames are selected SHALL change these frames alone: new objects, new frames included, SHALL look as before.

#### Scenario: The next shape after a dark frame
- **WHEN** the user gives a frame a black fill and a red outline, and then draws a rectangle and another frame
- **THEN** the rectangle looks as one drawn before, and the new frame is white with the thin edge
