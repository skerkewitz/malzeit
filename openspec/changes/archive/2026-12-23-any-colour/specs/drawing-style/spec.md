## ADDED Requirements

### Requirement: Any colour
Lines, outlines, texts, fills and notes SHALL take any colour, with or without transparency, written as
`#rrggbb` or `#rrggbbaa`. An object SHALL hold its colour itself, so that nothing chosen later changes it.
Anything else in place of a colour SHALL be refused.

#### Scenario: A colour of one's own
- **WHEN** a rectangle is selected, the user opens More colours in the inspector, then Custom…, and types `#7048e8` into Hex
- **THEN** the rectangle's outline is `#7048e8`, and the next shape drawn has the same colour

#### Scenario: Any colour for anything
- **WHEN** a rectangle is selected and the user picks Note pink as its line colour and Red as its fill
- **THEN** the outline is `#fcc2d7` and the fill `#e03131`

### Requirement: The palette
Where one colour is chosen from a few side by side, a button after them SHALL open all others; the colour buttons
of the quick bar SHALL open the same. It SHALL be a small panel with three rows of six: strong colours, light
ones and those of notes, for a fill also No fill, the colours used last, and Custom… for the picker. A click on a
colour SHALL pick it and close the panel. The colour in use SHALL look selected.

#### Scenario: One click picks
- **WHEN** a rectangle is selected and the user opens More colours in the inspector and clicks Note purple
- **THEN** the panel closes and the rectangle is `#d0bfff`

#### Scenario: A colour that is not in the palette
- **WHEN** a line in `#7048e8` is selected and the user opens Line colour in its quick bar
- **THEN** no colour of the palette looks selected, and the panel shows `#7048e8` as the current colour, which opens the picker with its values

### Requirement: The colour picker
Custom… SHALL open the picker in place of the palette, with a way back. It SHALL have a wheel for hue and
saturation, a slider for the brightness, one for the opacity, and fields for hex, RGB, HSL and the opacity in
percent. All SHALL follow each other. Arrow keys SHALL move the wheel and the sliders while they have the focus,
with Shift ten steps.

#### Scenario: The fields follow the wheel
- **WHEN** the picker is open and the user clicks the right edge of the wheel's middle
- **THEN** the HSL field shows a hue of 90, and hex and RGB show the same colour

#### Scenario: Values from elsewhere
- **WHEN** the user types `rgb(112, 72, 232)` into Hex, then `#7ae`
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
While the picker is open, the objects SHALL show its colour. Closing it, by Escape, by a press elsewhere or by a
key for the board, SHALL make the last colour one change in the history, before that press or key does what it
does. Ctrl+Z while the picker shows a colour SHALL take it back and close the picker.

#### Scenario: Several colours tried
- **WHEN** the user drags over the wheel for a selected black rectangle, presses Escape and then Ctrl+Z
- **THEN** the rectangle showed each colour, had the last one after Escape, and is black after Ctrl+Z

#### Scenario: Taken back in the picker
- **WHEN** the user drags over the wheel for a selected black rectangle and presses Ctrl+Z
- **THEN** the picker is closed, the rectangle is black, and there is nothing of it to redo

#### Scenario: On to another object
- **WHEN** the user picks a colour in the picker for one of two rectangles and clicks the other one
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
The panel SHALL show the last twelve colours of the picker that the palette does not have, the last one first.
They SHALL be each person's own, kept in the browser and not in the document. A click SHALL pick one with the
opacity it had.

#### Scenario: Use a colour again
- **WHEN** the user gave a rectangle `#7048e8` in the picker, reloads the page and opens More fills for an ellipse
- **THEN** `#7048e8` is under Recently used, and one click fills the ellipse with it

## MODIFIED Requirements

### Requirement: Six colours
The inspector and the pen's row SHALL offer six colours side by side: black `#1e1e1e`, red `#e03131`, blue
`#1971c2`, green `#2f9e44`, orange `#f08c00` and grey `#868e96`, where they show line colours (see `inspector` and
"A row of choices for the active tool" in `tool-selection`), and all others behind a button (see "The palette").
Notes have their own (see `sticky-notes`). The selected colour SHALL look selected in each. Black SHALL be selected
when the page loads.

#### Scenario: Pick a colour
- **WHEN** the pen is active and the user clicks the red colour in the inspector
- **THEN** red is the selected colour, and the next object is drawn in red

#### Scenario: Only notes selected
- **WHEN** the Select tool is active and two notes are selected
- **THEN** the inspector and the quick bar show the note colours

#### Scenario: A colour from the pen's row
- **WHEN** the pen is active and the user clicks blue in its row
- **THEN** blue looks selected in the row and in the inspector, and the next stroke is blue

### Requirement: Fill colours
The inspector SHALL offer, where it shows a shape's style, no fill and six light fills side by side: white
`#ffffff`, light grey `#f1f3f5`, light red `#ffe3e3`, light blue `#d0ebff`, light green `#d3f9d8` and light orange
`#ffe8cc`, and all others behind a button (see "The palette"). The selected fill SHALL look selected. No fill SHALL
be selected when the page loads.

#### Scenario: Pick a fill
- **WHEN** the shape tool is active and the user clicks light blue in the inspector and draws a rectangle
- **THEN** the rectangle is filled light blue

#### Scenario: A fill from elsewhere
- **WHEN** the user opens a file with a rectangle whose fill is `#1971c240` and selects it
- **THEN** the rectangle is filled a transparent blue, none of the seven fills looks selected, and the button for the others shows that blue
