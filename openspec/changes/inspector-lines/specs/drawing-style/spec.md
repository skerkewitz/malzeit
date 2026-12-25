# Spec Delta

## MODIFIED Requirements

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

### Requirement: The few follow the palette
The colours offered side by side for lines, fills, notes and grids SHALL be the ones malzeit offers there that are
in the board's palette, under their names in it. In the places of those taken out SHALL stand the first ones added
to the board.

#### Scenario: A colour of the board in reach
- **WHEN** the user adds `#7048e8` as "Brand" and takes Red out of the palette
- **THEN** the line colours in the inspector's popup of Outline are black, blue, green, orange, grey and Brand

### Requirement: When None is offered
None SHALL be possible as an outline while one of the selected shapes has a fill or a text, and for new shapes while a fill is chosen.
Otherwise it SHALL show and not be pickable (see "None as the colour of an outline" in `inspector`). Picking it SHALL leave shapes with neither as they are.

#### Scenario: Nothing else to be seen
- **WHEN** a rectangle without fill and text is selected
- **THEN** None cannot be picked

#### Scenario: Several shapes with None
- **WHEN** a filled rectangle and an empty one are selected and the user picks None
- **THEN** the filled one has no outline, and the empty one keeps its own

### Requirement: No None for an open arc
None as an outline SHALL NOT be pickable for an arc without a fill, also when it has a text. An arc that has None and loses its fill SHALL have a solid
outline.

#### Scenario: A gauge with its value
- **WHEN** an arc without a fill and with the text "42 %" is selected
- **THEN** None cannot be picked, and with a fill it can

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

### Requirement: The text size control
The text size SHALL be five buttons, 16, 24, 36, 64 and 96, and a field with the exact size, which comes first in the inspector (see "The popup of Font" in `inspector`). A typed size SHALL be
kept between 4 and 400, also when a press elsewhere ends the typing, and go to the texts it was typed for. A size
picked or typed SHALL be one change in the history.

#### Scenario: Type a text size
- **WHEN** a text is selected and the user types 48 into the field and presses Enter, then 1000
- **THEN** the text is size 48 with no button selected, then size 400
