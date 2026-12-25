# Spec Delta

## MODIFIED Requirements

### Requirement: Headings and lists
With Markdown on, a line starting with one to six `#` and a space SHALL be a heading
in bold (see "The size of headings"). A line starting with `-`, `*` or `+` and a space SHALL be a
bullet item, one starting with a number, `.` or `)` and a space a numbered item with that number,
and an item starting with `[ ]` or `[x]` an empty or a ticked box. An item indented under another
SHALL be one level deeper. Each typed line SHALL stay a line of its own.

#### Scenario: A checklist
- **WHEN** the user writes "- [ ] slides" and "- [x] room" on two lines of a new note and presses Escape
- **THEN** the note shows an empty box before "slides" and a ticked box before "room", and no brackets

#### Scenario: Bold and a heading
- **WHEN** the user writes "# Plan" and "ship **today**" on two lines of a new note and presses Escape
- **THEN** the note shows "Plan" larger and bold, and "ship today" with "today" bold, without the hash and the stars

### Requirement: The background of a code block
A code block SHALL lie on one background as wide as the text's area, and in a text without
a width as wide as its widest line. The background SHALL be a faint shade of what is below it, and solid
for code in colours (see "Colours in a code block"). The code SHALL be aligned left also where the text is
centred.

#### Scenario: A code block in a centred shape
- **WHEN** the user writes "Run", "```", "npm ci" and "```" on four lines of a new rectangle and presses Escape
- **THEN** "Run" is centred, and "npm ci" starts at the left on a background as wide as the rectangle's text area

### Requirement: The size of a table
Columns SHALL be as wide as their content. Where the table would be wider than the text's area, they SHALL be
narrower in proportion, but as wide as their longest word where that is possible, and the text SHALL wrap in the
cells. A text that shrinks to fit its object SHALL also shrink until the words of its tables fit their columns; a
very long word MAY break. In a text without a width the cells SHALL NOT wrap.

#### Scenario: A wide table in a note
- **WHEN** a note of the usual size shows a table with a cell of many words
- **THEN** the table is as wide as the note's text area, the cell's words are on several lines, none is broken, and all of it is inside the note

#### Scenario: A wide table in a text
- **WHEN** a text shows the same table
- **THEN** each row is one line high, and the text's box is as wide as the table

#### Scenario: A wide table in a text with a width
- **WHEN** a text shows the same table and the user makes it narrower than the table
- **THEN** the table is as wide as the text, and the cell's words are on several lines

## ADDED Requirements

### Requirement: The size of headings
A heading with one, two or three `#` SHALL be larger than the text, the larger the fewer it has. One with four, five
or six SHALL be as large as the text.

#### Scenario: Small headings
- **WHEN** the user writes "### Plan", "#### Rooms" and "today" on three lines of a new note and presses Escape
- **THEN** "Plan" is larger than "today" and bold, and "Rooms" is bold and as large as "today"
