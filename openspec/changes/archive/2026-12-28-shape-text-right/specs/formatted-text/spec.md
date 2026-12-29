# formatted-text Delta

## MODIFIED Requirements

### Requirement: The background of a code block
A code block SHALL lie on one background as wide as the text's area, and in a text without
a width as wide as its widest line. The background SHALL be a faint shade of what is below it, and solid
for code in colours (see "Colours in a code block"). The code SHALL be aligned left also where the text is
centred or aligned right.

#### Scenario: A code block in a centred shape
- **WHEN** the user writes "Run", "```", "npm ci" and "```" on four lines of a new rectangle and presses Escape
- **THEN** "Run" is centred, and "npm ci" starts at the left on a background as wide as the rectangle's text area

### Requirement: Alignment in a table
A colon at the left, at both ends or at the right of a column's hyphens SHALL align its cells left, centred or
right, and without one they SHALL be aligned left. In text that is centred or aligned right the table SHALL be centred as a whole.

#### Scenario: A column of numbers
- **WHEN** a table in a note has the line "|:----|-----:|" below its header
- **THEN** the cells of the first column start at the same place, and those of the second end at the same place
