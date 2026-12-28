# shape-text Specification

## Purpose

Text inside a shape, so that the boxes of a sketch carry their labels and move, resize and
export together with them.

## Requirements

### Requirement: Write in a shape
With the Select tool, a double-click on a shape, or Enter while exactly one shape is selected,
SHALL open the shape for writing, with the caret at the end of its text. Writing SHALL end as it
does for a note (see `sticky-notes`): Escape or a click elsewhere. The tool SHALL stay Select.

#### Scenario: Label a rectangle
- **WHEN** the Select tool is active, the user double-clicks a rectangle, types "API" and presses Escape
- **THEN** the rectangle shows "API" inside it, and the Select tool is still active

#### Scenario: Enter on a selected shape
- **WHEN** a diamond is selected and the user presses Enter and types "ok?"
- **THEN** the diamond shows "ok?"

### Requirement: Text sits in the middle of the shape
A shape's text SHALL be centred vertically in the area inside the shape's outline, with a small
margin, and horizontally unless it is aligned left or right (see "Text alignment"). It SHALL wrap at spaces
to that area's width; a word longer than a line SHALL be broken. The text SHALL be drawn over
the shape's fill, in the colour of its outline unless it has one of its own (see "Text colour").

#### Scenario: Centred
- **WHEN** a rectangle 200 wide and 100 high holds "API"
- **THEN** the word is drawn in the middle of the rectangle, in the rectangle's colour

#### Scenario: Inside a diamond
- **WHEN** a diamond holds a sentence of ten words
- **THEN** the sentence wraps to the diamond's inner area and does not cross its outline

### Requirement: Text size
A shape's text SHALL have a size from 4 to 400 board units, chosen as `drawing-style` says; new shapes
SHALL get 24, or the size picked last for a shape. How the size is used depends on how the text fits.

#### Scenario: Large text
- **WHEN** the user sets the text size of a large rectangle holding "API" to 36
- **THEN** "API" is 36 units high

### Requirement: How the text fits
A shape's text SHALL fit in one of three ways, chosen per shape: shrink, the default, shows it at
its size or smaller so that all of it fits inside the shape, as on a note; grow keeps its size
and makes the shape taller, downwards, while the text needs more room; overflow keeps its size
and lets the lines run out of the shape above and below.

#### Scenario: Shrink
- **WHEN** the user types a sentence of forty words into a small rectangle that shrinks its text
- **THEN** the whole sentence is inside the rectangle, in letters smaller than 24 units

#### Scenario: Grow
- **WHEN** the user types a sentence of forty words into a small rectangle that grows
- **THEN** the text is 24 units high and the rectangle has grown downwards until the sentence fits

#### Scenario: Overflow
- **WHEN** the user types a sentence of forty words into a small rectangle that overflows
- **THEN** the text is 24 units high and its first and last lines are outside the rectangle

### Requirement: Shape text and resizing
When a shape is resized, its text SHALL be laid out again for the new size. A shape that grows
SHALL NOT get shorter than its text needs; a resize that would make it shorter SHALL leave it at
that height. The text SHALL keep its size when the shape is resized.

#### Scenario: Wider rectangle
- **WHEN** a rectangle holding two lines of text is made twice as wide
- **THEN** the text is laid out again and fits on fewer lines

#### Scenario: Grow keeps the text inside
- **WHEN** a growing rectangle holds four lines and the user drags its bottom right handle up past them
- **THEN** the rectangle stays tall enough for the four lines

### Requirement: Empty text is not kept
Closing a shape with only spaces and line breaks in it SHALL leave the shape without text.

#### Scenario: Only spaces
- **WHEN** the user writes three spaces into an empty rectangle and presses Escape
- **THEN** the rectangle has no text

### Requirement: Several lines in a shape
While a shape is open for writing, Enter SHALL start a new line in its text.

#### Scenario: Two lines in a shape
- **WHEN** the user writes "API" in a rectangle, presses Enter and types "r"
- **THEN** the rectangle's text is "API" and "r" on two lines

### Requirement: Text in round corners
In a rectangle with rounded corners, the area for its text SHALL keep clear of the corners, so
that the text does not cross the outline, also in a pill.

#### Scenario: Text in a pill
- **WHEN** a rectangle 200 wide and 60 high with a radius of 9999 holds a sentence that fills its width
- **THEN** the sentence wraps inside the pill's straight part and does not cross its round ends

### Requirement: Growing with kept proportions
A shape whose text grows and that keeps its proportions SHALL grow in width as well as in height,
in the same ratio, from its top left corner, until the text fits.

#### Scenario: A growing circle
- **WHEN** the user types a sentence of forty words into a circle 100 by 100 whose text grows
- **THEN** the circle has grown until the sentence fits, and it is still as wide as it is high

### Requirement: Text alignment
Every shape SHALL have its text centred, the default, or aligned left or right in the area for its text, with
Markdown on or off, also while it is being written. At the right a line SHALL end where it does in the field: with the
spaces typed at its end, without those at which it wraps. Changing it (where, see "Text of shapes and texts in the inspector" in
`inspector`) SHALL change all selected shapes in one undo step.

#### Scenario: Align the text left
- **WHEN** a rectangle holding "API" is selected and the user picks left as its text alignment
- **THEN** "API" starts at the left of the area for its text, and Ctrl+Z centres it again

#### Scenario: Align the text right
- **WHEN** a rectangle holding "API" is selected and the user picks right as its text alignment
- **THEN** "API" ends at the right of the area for its text, and Ctrl+Z centres it again

#### Scenario: Write in text aligned right
- **WHEN** the user opens a rectangle whose text is aligned right, with a letter spacing or with spaces after a word, and closes it again
- **THEN** the words are at the same place before, while and after writing

#### Scenario: Align several shapes
- **WHEN** two shapes with text, one of them aligned left, are selected and the user picks left
- **THEN** the text of both is aligned left

### Requirement: Markdown in a shape
A shape with Markdown on SHALL show its text formatted as `formatted-text` says, in its text size,
headings as much larger as in a note, and fitted as its text fit says. A text without marks, lists and links SHALL look the
same with Markdown on or off.

#### Scenario: A bold label
- **WHEN** the user writes "**API**" in a new rectangle and presses Escape
- **THEN** the rectangle shows "API" in bold in its middle, without the stars

#### Scenario: A link in a shape without fill
- **WHEN** a rectangle without fill shows the link "plan" to "https://example.com/plan", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab

#### Scenario: A growing shape with a link
- **WHEN** a rectangle grows with its text and the user writes "plan" as a link to an address of several lines and presses Escape
- **THEN** the rectangle is no taller than before writing, as "plan" fits it

### Requirement: Lists in a centred shape
In a shape with Markdown on whose text is centred, paragraphs and headings SHALL be centred line by
line, and list items that follow each other SHALL be aligned left as one block, which is centred.
In a shape whose text is aligned right, paragraphs and headings SHALL end at the right line by line, and lists, code blocks and
tables SHALL lie where they do in a centred one. In a shape whose text is aligned left, all lines SHALL start at the left as in a note.

#### Scenario: A list in a centred shape
- **WHEN** the user writes "Release", "- a" and "- longer" on three lines of a new rectangle and presses Escape
- **THEN** "Release" is centred, and the two bullets are below each other, neither at the left edge

#### Scenario: A list in a shape aligned right
- **WHEN** the text of a rectangle with "Release", "- a" and "- longer" on three lines is centred and the user picks right
- **THEN** "Release" ends at the right, and the two bullets stay where they were

### Requirement: Ticking a box in a shape
A box in a shape SHALL be ticked and unticked, and the pointer SHALL show the same on it, as "Ticking a
box" and "What the pointer shows on a box" in `formatted-text` say, with the text centred or aligned
left or right, and also inside a shape without fill.

#### Scenario: Tick a box in a shape
- **WHEN** a rectangle without fill shows empty boxes before "slides" and "room", Select is active and the user Ctrl+clicks the box before "slides"
- **THEN** that box is ticked, the rectangle's text holds "- [x] slides", the selection does not change, and the same click again empties the box

#### Scenario: Tick a box in text aligned left
- **WHEN** the text of a rectangle with an empty box is aligned left and the user Ctrl+clicks the box
- **THEN** the box is ticked

#### Scenario: A box in a locked shape
- **WHEN** a rectangle with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

#### Scenario: A box in a grouped shape
- **WHEN** a rectangle with an empty box is in a group and the user Ctrl+clicks the box
- **THEN** the box is ticked, and the group is not selected

#### Scenario: The tooltip of a box in a shape
- **WHEN** a rectangle without fill shows an empty box and the user rests the pointer on it with Select active
- **THEN** a tooltip shows "Tick" and Ctrl+click, and the pointer is a hand once the user holds Ctrl

### Requirement: Text in the further shapes
The text of a hexagon, a parallelogram and a trapezoid SHALL be laid out between their sloped sides, that of a
double-sided box between its inner lines, that of a double circle inside the inner circle, and that of a
notched flag to the right of its notch.

#### Scenario: Text beside the inner lines
- **WHEN** the user writes a text of several words in a double-sided box
- **THEN** the text wraps between the two inner lines and touches neither

### Requirement: Text colour
The text of a shape SHALL be able to have any colour of its own, with an opacity of its own, and keep it when the
outline's colour changes. Without one, the default, it SHALL have the outline's colour, whatever the fill. Changing
it SHALL change all selected shapes in one step of the undo history, and no shape drawn later.

#### Scenario: White text on a dark fill
- **WHEN** a black rectangle filled blue holds "API" and the user picks White as its text colour
- **THEN** "API" is white and the outline still black, also in an export as SVG, and Ctrl+Z makes the text black again

#### Scenario: Another outline
- **WHEN** a rectangle has black as its text colour, another has none, both hold text, and the user makes both red
- **THEN** both outlines are red, the first text is black and the second red

#### Scenario: Back to the outline
- **WHEN** a red rectangle has white text and the user picks As the outline
- **THEN** its text is red

#### Scenario: Write in the text colour
- **WHEN** a rectangle filled black with white text is opened for writing
- **THEN** the text being written is white

### Requirement: Text in a polygon
The text of a polygon SHALL be laid out in the largest upright rectangle found inside its outline, also when the outline
has notches or curves. The same corners SHALL give the same rectangle in every browser. Where that rectangle is narrower or lower
than a tenth of the box, or too narrow for a few letters, the text SHALL have the whole box.

#### Scenario: Text in an L
- **WHEN** the user writes several words in a polygon in the form of an L with a wide foot
- **THEN** the text is in the foot and touches no side

#### Scenario: A polygon without room
- **WHEN** the user writes in a polygon that is a thin slanted strip
- **THEN** the text is in the middle of its box

#### Scenario: Text in a drop
- **WHEN** the user writes several words in a polygon whose lower corners are smooth, so that it is wider below than its corners
- **THEN** the text is inside the outline and touches no side

### Requirement: The text of a shape at an angle
How a text fits its shape, wraps and lets it grow SHALL be worked out as if the shape were upright. While the text of a shape at an
angle is written, its field SHALL be upright, at the middle of the place the text has in the turned shape and at the size it has; the
shape SHALL stay at its angle without its text meanwhile. A shape that grows SHALL keep its own upper left corner where it is on
the board.

#### Scenario: Write in a shape at an angle
- **WHEN** the user double-clicks a rectangle at 90°, writes a word and presses Escape
- **THEN** the field was upright at the middle of the rectangle, and the word stands in the rectangle at 90°

#### Scenario: A shape at an angle grows with its text
- **WHEN** a rectangle at 90° with Grow gets more lines than fit
- **THEN** it is higher in its own directions, and the corner that is its upper left one is where it was

### Requirement: Text in an arc
The text of an arc SHALL be laid out as in the ellipse that fills its box, whatever its angles, its fill and its hole are.

#### Scenario: The value of a gauge
- **WHEN** the user double-clicks in the middle of a selected arc without a fill, types "78 %" and turns the arc's end
- **THEN** the text stands in the middle of the ellipse before and after

### Requirement: Space around the text of a small shape
The space between a shape's edge and its text SHALL be 8 units on every side where the shorter side of the shape is at least 44
units, and 8/44 of the shorter side where that is less, for every kind of shape.

#### Scenario: Half of a low box
- **WHEN** a rectangle 44 high whose text shrinks holds "Gain" and is scaled to 50%
- **THEN** it is 22 high and "Gain" is shown half as large as before

#### Scenario: Resized to the same size
- **WHEN** of two equal rectangles 44 high that hold "Gain" one is scaled to 50% and the other is resized to the same width and height
- **THEN** "Gain" is shown equally large in both
