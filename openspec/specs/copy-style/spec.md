# copy-style Specification

## Purpose

Making objects look like another one: copying the style of an object, without its place, size or text, and
pasting all or parts of it onto others.

## Requirements

### Requirement: Copy a style
Ctrl+Shift+C (Command for Ctrl on macOS) and Copy style SHALL keep the style of the selected objects: line
colour, width, line style, heads, route, fill, corners, shadow, text size, font, text colour and note colour,
defaults included. Of
several objects it SHALL keep what those that have an attribute share. The clipboard SHALL stay as it is. The
style SHALL stay until another is copied or the page is closed. Objects without one SHALL give
a notice and leave the style copied before.

#### Scenario: The clipboard stays
- **WHEN** the user copies a note, then the style of a rectangle, and presses Ctrl+V
- **THEN** the board has a second note

#### Scenario: Style of several
- **WHEN** the user copies the style of a red rectangle 3 wide and a red rectangle 8 wide and pastes it onto a black line 1 wide
- **THEN** the line is red and still 1 wide

#### Scenario: Nothing to copy
- **WHEN** an image without a shadow is selected and the user presses Ctrl+Shift+C
- **THEN** a notice says that there is no style to copy

#### Scenario: The text colour goes along
- **WHEN** the user copies the style of a shape with white text and pastes it onto one with text as the outline
- **THEN** the second text is white too

#### Scenario: Paste a font
- **WHEN** the user copies the style of a handwritten text and pastes it onto one in Sans, and then that of a text without a font
- **THEN** the text is handwritten, and then in the system's font

### Requirement: Paste a style
Ctrl+Shift+V and Paste style SHALL give each selected object the copied attributes it has itself and leave out
the rest, as one change. A connector's line style and a shape's outline style SHALL count as one attribute.
Locked objects SHALL stay as they are, new objects SHALL look as before, and a shape with a meaning SHALL keep
its corners. When nothing fits, or no style is copied, a notice SHALL say so.

#### Scenario: From arrow to arrow
- **WHEN** the user copies the style of a red dashed line 6 wide without heads and pastes it onto a black arrow
- **THEN** the arrow is red, dashed, 6 wide and has no head, and its text and ends are as before

#### Scenario: From an arrow to a shape
- **WHEN** the user copies the style of a red dashed arrow and pastes it onto a rectangle filled light blue
- **THEN** the rectangle's outline is red and dashed, and its fill is still light blue

#### Scenario: Undo a paste
- **WHEN** the user pastes a style onto three objects and presses Ctrl+Z
- **THEN** all three look as before

#### Scenario: Nothing fits
- **WHEN** the user copies the style of a note and pastes it onto a pen stroke
- **THEN** the stroke is unchanged, and a notice says that nothing of the style fits

#### Scenario: Nothing copied yet
- **WHEN** the user presses Ctrl+Shift+V with a rectangle selected before any style was copied
- **THEN** a notice says how to copy one

#### Scenario: In a text
- **WHEN** a style is copied and the user presses Ctrl+Shift+V while writing in a note
- **THEN** the note's colour stays, and the browser pastes the clipboard's text

### Requirement: Choose what to paste
Ctrl+Shift+Alt+V and Paste parts of style… SHALL list the attributes a paste would change, each with its old
value, "Mixed" where the objects differ, and its new one, all ticked. Enter or Paste SHALL paste what is ticked
as one change. Escape, Cancel, a press elsewhere and another selection SHALL close the list and change nothing.
When nothing would change, a notice SHALL say so.

#### Scenario: Only the colour
- **WHEN** the user copies the style of a red line 6 wide, opens the list for a black arrow, unticks all but Line colour and presses Enter
- **THEN** the arrow is red, and its width and head are as before

#### Scenario: What the list shows
- **WHEN** a red rectangle 6 wide was copied and the list opens for a black rectangle and a blue one, both 6 wide
- **THEN** it shows Line colour from Mixed to Red, and no width

#### Scenario: Escape closes the list
- **WHEN** the list is open and the user presses Escape
- **THEN** it closes, nothing has changed, and the objects are still selected

#### Scenario: Alike already
- **WHEN** the user opens the list for the object whose style was just copied
- **THEN** no list opens, and a notice says that it looks like the style already

### Requirement: The look of a diagram in a style
The look of a diagram (see `mermaid-diagrams`) SHALL be one of the attributes of a style, for copying, for pasting
and in the list of parts. A diagram that takes a look SHALL be sized as when the look is chosen in the inspector.

#### Scenario: The look of a diagram goes along
- **WHEN** the user copies the style of a diagram in the look Mermaid and pastes it onto one in Board
- **THEN** the second has the look Mermaid, the size that gives it, and its own source

### Requirement: The width of a text in a style
The style of a text that has a width SHALL hold it. Only texts that have a width themselves SHALL take it, and the
style of a text without one SHALL leave the width of others as it is.

#### Scenario: The width of a text goes along
- **WHEN** the user copies the style of a text 200 wide and pastes it onto a text 300 wide and a text without a width
- **THEN** the first is 200 wide, and the second still has no width

### Requirement: No outline in a style
A copied style SHALL hold None as an outline style. A connector SHALL keep its own line style when it is pasted, and so
SHALL a shape that would have neither fill nor text afterwards. The list of attributes SHALL leave it out where all keep
their own.

#### Scenario: None goes along with the fill
- **WHEN** the user copies the style of a filled rectangle without an outline and pastes it onto an empty rectangle
- **THEN** the second rectangle has the fill and no outline

#### Scenario: None pasted onto an arrow
- **WHEN** the user copies the style of a filled red rectangle without an outline and pastes it onto a dashed black arrow
- **THEN** the arrow is red and still dashed

### Requirement: The angle is no style
Copy style and Paste style SHALL leave the angle out.

#### Scenario: The style of a shape at an angle
- **WHEN** the user copies the style of a red rectangle at 30° and pastes it onto a black one that is upright
- **THEN** that one is red and upright

### Requirement: Ends in a style
A copied style SHALL hold whether ends are round or flat, when an object it was copied from shows it. Pasted, it SHALL change arcs and connectors that then
have an end to show. The angles and the hole of an arc SHALL NOT be part of a style.

#### Scenario: Flat ends go along
- **WHEN** the user copies the style of an arc with flat ends and pastes it onto a line and another arc
- **THEN** both have flat ends, and the other arc has its own angles

### Requirement: Weight and letter spacing in a style
A copied style SHALL have the weight and the letter spacing of texts and shapes, also Regular and 0%.

#### Scenario: Paste a weight
- **WHEN** the user copies the style of a semibold text with a letter spacing of 10% and pastes it onto a shape, and then that of a text with neither
- **THEN** the shape's text is semibold and spaced by 10%, and then has neither

### Requirement: The opacity in a style
A copied style SHALL hold the opacity as the inspector shows it: of a whole group the group's, else the object's own. Pasting
SHALL set it in the same way, and the list of parts SHALL offer it. An image SHALL have a style only while it is faded or has
a shadow. An opacity that the selected objects have already SHALL NOT count as something that fits.

#### Scenario: The opacity goes along
- **WHEN** the user copies the style of a group of 40% and pastes it onto an image
- **THEN** the image has 40%

#### Scenario: Leave the opacity out
- **WHEN** the user copies the style of a red line of 40%, opens the list for a black line, unticks Opacity and presses Enter
- **THEN** the line is red and still has 100%

### Requirement: Shadow in a style
A copied style SHALL hold the shadow of a shape, also None, and that of an image that has one. Pasted, a shadow SHALL go to shapes and images.

#### Scenario: From a button to a screenshot
- **WHEN** the user copies the style of a raised shape and pastes it onto an image
- **THEN** the image is raised too

### Requirement: Smooth corners are no style
Copy style and Paste style SHALL leave alone which corners of a polygon are smooth, as they do its corners.

#### Scenario: Paste a style on a curved polygon
- **WHEN** the user copies the style of a red polygon with smooth corners and pastes it onto a black one with sharp corners
- **THEN** that one is red and its corners are sharp

### Requirement: Gradient in a style
A copied style SHALL hold the gradient of a shape, or that its fill is plain, as a part of its own beside the fill. A gradient SHALL NOT be pasted onto a shape
that has no fill then.

#### Scenario: A gradient in a style
- **WHEN** the user copies the style of a shape with a gradient and pastes it onto a white shape
- **THEN** the white shape has the same fill and gradient

### Requirement: The style of a frame
A copied style SHALL hold the fill, the gradient and the outline of a frame, and paste between frames and shapes. The thin edge SHALL go from frame to
frame, and leave the lines of other objects as they are. No fill SHALL NOT be pasted onto a frame that would have no outline either.

#### Scenario: From a rectangle to a frame
- **WHEN** the user copies the style of a dark rectangle with a red dashed outline 6 wide and pastes it onto a frame
- **THEN** the frame has the same fill and outline, and its name and what it holds are as before

#### Scenario: The thin edge goes along
- **WHEN** the user copies the style of a light blue frame with the thin edge and pastes it onto a frame with a red outline and a rectangle with one
- **THEN** both are light blue, the frame has the thin edge, and the rectangle's outline is still red
