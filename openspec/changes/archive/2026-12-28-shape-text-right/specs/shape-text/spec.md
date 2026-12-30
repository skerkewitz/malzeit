# shape-text Delta

## MODIFIED Requirements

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
