## ADDED Requirements

### Requirement: Tables
With Markdown on, a line of cells between pipes, a line of hyphens below it and the lines after that SHALL
show as a table: a grid of thin lines in the text's colour, weaker than the text, with the first line as a bold
header above a thicker line, and without the pipes and the line of hyphens. Marks inside a line and links
SHALL work in a cell.

#### Scenario: A table in a note
- **WHEN** the user writes "| Who | Days |", "|:----|-----:|" and "| **Anna** | 3 |" on three lines of a new note and presses Escape
- **THEN** the note shows a grid with "Who" and "Days" in bold above "Anna" in bold and "3", and no pipes and hyphens

#### Scenario: A link in a table
- **WHEN** the second column of a table in a note holds the link "plan" and the user Ctrl+clicks "plan"
- **THEN** its address opens in a new tab

### Requirement: Alignment in a table
A colon at the left, at both ends or at the right of a column's hyphens SHALL align its cells left, centred or
right, and without one they SHALL be aligned left. In centred text the table SHALL be centred as a whole.

#### Scenario: A column of numbers
- **WHEN** a table in a note has the line "|:----|-----:|" below its header
- **THEN** the cells of the first column start at the same place, and those of the second end at the same place

### Requirement: What counts as a table
What is a table SHALL follow GitHub. The line of hyphens SHALL have as many cells as the header; otherwise
all SHALL show as typed. The pipes at the ends of a line may be left out. The table SHALL go on up to an empty
line or the start of another block. A row with fewer cells SHALL be filled up with empty ones, and cells too
many SHALL NOT show. `\|` SHALL be a pipe in a cell, and any other pipe SHALL end the cell, also in inline code.
In a code block there SHALL be no table.

#### Scenario: No line of hyphens
- **WHEN** the user writes "| a | b |" and "| 1 | 2 |" on two lines of a new note and presses Escape
- **THEN** the note shows both lines as typed

#### Scenario: Missing and extra cells
- **WHEN** a table of two columns has a row "| 1 |" and a row "| 1 | 2 | 3 |"
- **THEN** the first row shows "1" and an empty cell, and the second "1" and "2"

### Requirement: The size of a table
Columns SHALL be as wide as their content. Where the table would be wider than the text's area, they SHALL be
narrower in proportion, but as wide as their longest word where that is possible, and the text SHALL wrap in the
cells. A text that shrinks to fit its object SHALL also shrink until the words of its tables fit their columns; a
very long word MAY break. In a text, whose lines do not wrap, the cells SHALL NOT wrap.

#### Scenario: A wide table in a note
- **WHEN** a note of the usual size shows a table with a cell of many words
- **THEN** the table is as wide as the note's text area, the cell's words are on several lines, none is broken, and all of it is inside the note

#### Scenario: A wide table in a text
- **WHEN** a text shows the same table
- **THEN** each row is one line high, and the text's box is as wide as the table

### Requirement: Formatting keys in a table
While an object with Markdown on is open for writing, the formatting keys SHALL mark each selected cell of a table
on its own, and SHALL NOT change its pipes and its line of hyphens. Enter SHALL start a plain line there.

#### Scenario: Bold a row
- **WHEN** the user selects the row "| Anna | Export |" of a table in a note and presses Ctrl+B
- **THEN** the row reads "| **Anna** | **Export** |", and a second Ctrl+B takes the marks away
