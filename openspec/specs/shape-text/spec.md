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
A shape's text SHALL be centred horizontally and vertically in the area inside the shape's
outline, with a small margin, and SHALL wrap at spaces to that area's width; a word longer than
a line SHALL be broken. The text SHALL be drawn in the shape's outline colour, over its fill.

#### Scenario: Centred
- **WHEN** a rectangle 200 wide and 100 high holds "API"
- **THEN** the word is drawn in the middle of the rectangle, in the rectangle's colour

#### Scenario: Inside a diamond
- **WHEN** a diamond holds a sentence of ten words
- **THEN** the sentence wraps to the diamond's inner area and does not cross its outline

### Requirement: Text size
A shape's text SHALL have a size of 16, 24 or 36 board units, small, medium or large; new shapes
SHALL get 24. How the size is used depends on how the text fits.

#### Scenario: Large text
- **WHEN** the user sets the text size of a large rectangle holding "API" to large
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
