## ADDED Requirements

### Requirement: Code blocks
With Markdown on, the lines between a line that starts with three or more backticks and the next line of
at least as many backticks alone SHALL show as a code block, without the two fences: in a monospaced font
with their spaces, and with marks, list markers and addresses as typed. Without a closing fence the block
SHALL go to the end of the text. The language after the opening fence SHALL stay in the text and SHALL
NOT show.

#### Scenario: A code block in a note
- **WHEN** the user writes "Run", "```sh", "if **x**", "  - npm" and "```" on five lines of a new note and presses Escape
- **THEN** the note shows "Run", and below it "if **x**" and "  - npm" as typed in a monospaced font on one background, without backticks and without "sh"

#### Scenario: No closing fence
- **WHEN** the user writes "```", "a" and "# b" on three lines of a new note and presses Escape
- **THEN** the note shows "a" and "# b" as a code block

### Requirement: The background of a code block
A code block SHALL lie on one faint background as wide as the text's area, and in a text, whose lines do
not wrap, as wide as its widest line. The code SHALL be aligned left also where the text is centred.

#### Scenario: A code block in a centred shape
- **WHEN** the user writes "Run", "```", "npm ci" and "```" on four lines of a new rectangle and presses Escape
- **THEN** "Run" is centred, and "npm ci" starts at the left on a background as wide as the rectangle's text area

### Requirement: Long lines of code
Every note, shape and connector SHALL have the long lines of its code blocks wrap or be cut off, and wrap
until the user changes it (where, see "Long lines of code in the inspector" in `inspector`), as one step of
the undo history. A line that wraps SHALL go on further in than it starts, and nothing of it SHALL be lost.
A line that is cut off SHALL end at the edge of the background, and its length SHALL make neither the text
smaller nor the object larger.

#### Scenario: A long command
- **WHEN** a note shows a code block with one line that is wider than the note
- **THEN** the line goes on below, a little further in, and all its words show inside the note

#### Scenario: Cut long lines off
- **WHEN** a note shows wrapped lines of code, and the user selects it and picks Cut off in the inspector
- **THEN** each line of code is one line that ends at the edge of its background, the text is larger than before, and Ctrl+Z wraps the lines again

### Requirement: Writing in a code block
While an object with Markdown on is open for writing and the caret is in a code block, Enter SHALL start a
line with the same indent and no list marker, and the formatting keys SHALL NOT put marks on the lines of
the block or its fences. Between the fences Tab SHALL put in two spaces, or indent every line of a
selection over several, and Shift+Tab SHALL take one such indent away. Elsewhere Tab SHALL keep its usual
meaning.

#### Scenario: Enter in a code block
- **WHEN** the user writes "```" and "  - a" on two lines of a new note, presses Enter and types "b"
- **THEN** the field shows "```", "  - a" and "  b" on three lines

#### Scenario: Tab in a code block
- **WHEN** the caret is in an empty line below "```" in a note and the user presses Tab and types "a"
- **THEN** the field shows "  a" in that line and keeps the focus, and Shift+Tab takes the two spaces away

#### Scenario: Formatting keys in a code block
- **WHEN** the user selects a word between two fences in a note and presses Ctrl+B
- **THEN** the text does not change
