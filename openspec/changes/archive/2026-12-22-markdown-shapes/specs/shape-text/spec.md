# shape-text Delta

## MODIFIED Requirements

### Requirement: Text sits in the middle of the shape
A shape's text SHALL be centred vertically in the area inside the shape's outline, with a small
margin, and horizontally unless it is aligned left (see "Text alignment"). It SHALL wrap at spaces
to that area's width; a word longer than a line SHALL be broken. The text SHALL be drawn in the
shape's outline colour, over its fill.

#### Scenario: Centred
- **WHEN** a rectangle 200 wide and 100 high holds "API"
- **THEN** the word is drawn in the middle of the rectangle, in the rectangle's colour

#### Scenario: Inside a diamond
- **WHEN** a diamond holds a sentence of ten words
- **THEN** the sentence wraps to the diamond's inner area and does not cross its outline

## ADDED Requirements

### Requirement: Text alignment
Every shape SHALL have its text centred, the default, or aligned left in the area for its text, with
Markdown on or off, also while it is being written. Changing it (where, see "Text of shapes and
texts in the inspector" in `inspector`) SHALL change all selected shapes in one step of the undo
history.

#### Scenario: Align the text left
- **WHEN** a rectangle holding "API" is selected and the user picks left as its text alignment
- **THEN** "API" starts at the left of the area for its text, and Ctrl+Z centres it again

#### Scenario: Align several shapes
- **WHEN** two shapes with text, one of them aligned left, are selected and the user picks left
- **THEN** the text of both is aligned left

### Requirement: Markdown in a shape
A shape with Markdown on SHALL show its text formatted as a note does (see "Marks inside a line",
"Headings and lists", "Links in a note", "Allowed addresses" and "Opening a link" in
`sticky-notes`), in its text size, headings larger, and fitted as its text fit says. A text without
marks, lists and links SHALL look the same with Markdown on or off.

#### Scenario: A bold label
- **WHEN** the user writes "**API**" in a new rectangle and presses Escape
- **THEN** the rectangle shows "API" in bold in its middle, without the stars

#### Scenario: A link in a shape without fill
- **WHEN** a rectangle without fill shows the link "plan" to "https://example.com/plan", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab

#### Scenario: A growing shape with a link
- **WHEN** a rectangle grows with its text and the user writes "plan" as a link to an address of several lines and presses Escape
- **THEN** the rectangle is no taller than before writing, as "plan" fits it

### Requirement: Writing Markdown in a shape
While a shape with Markdown on is open for writing, it SHALL show its text as typed, with the keys of
notes (see "Formatting keys while writing" and "Lists continue on Enter" in `sticky-notes`).

#### Scenario: Bold with a key in a shape
- **WHEN** the user writes "API" in a new rectangle, selects it and presses Ctrl+B
- **THEN** the field shows "**API**"

### Requirement: Lists in a centred shape
In a shape with Markdown on whose text is centred, paragraphs and headings SHALL be centred line by
line, and list items that follow each other SHALL be aligned left as one block, which is centred.
In a shape whose text is aligned left, all lines SHALL start at the left as in a note.

#### Scenario: A list in a centred shape
- **WHEN** the user writes "Release", "- a" and "- longer" on three lines of a new rectangle and presses Escape
- **THEN** "Release" is centred, and the two bullets are below each other, neither at the left edge

### Requirement: Markdown switch for shapes
Every shape SHALL have Markdown on or off. New shapes, recognized ones included, SHALL have it on when
the page loads. The switch (where, see `inspector`) SHALL turn it on or off for the selected shapes
and texts and for the shapes and texts made next, and SHALL NOT change what new notes get. Shapes
that come from an older malzeit SHALL have it off. Turning it on or off SHALL be one step of the
undo history.

#### Scenario: Turn Markdown off for a shape
- **WHEN** a rectangle shows "API" in bold from "**API**", the user selects it and picks Plain in the inspector
- **THEN** the rectangle shows "**API**", and Ctrl+Z shows "API" in bold again

#### Scenario: Plain shapes drawn next
- **WHEN** the shape tool is active, the user picks Plain in the inspector, draws a rectangle and writes "*a*" in it
- **THEN** the rectangle shows "*a*" as typed, and a new note still has Markdown on
