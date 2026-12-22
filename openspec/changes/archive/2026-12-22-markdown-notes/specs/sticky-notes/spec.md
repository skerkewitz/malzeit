## ADDED Requirements

### Requirement: Marks inside a line
A note with Markdown on SHALL show its text formatted once writing ends: `**bold**` and
`__bold__` bold, `*italic*` and `_italic_` italic, `~~struck~~` struck through, and
`` `code` `` in a monospaced font on a faint background, without the marks. A mark without its
partner, a mark inside code, an underscore inside a word and a mark after a backslash SHALL show
as typed.

#### Scenario: A star on its own
- **WHEN** the user writes "2 * 3" in a new note and presses Escape
- **THEN** the note shows "2 * 3" as typed

### Requirement: Headings and lists
In a note with Markdown on, a line starting with one to six `#` and a space SHALL be a heading,
larger and bold the fewer `#` it has. A line starting with `-`, `*` or `+` and a space SHALL be a
bullet item, one starting with a number, `.` or `)` and a space a numbered item with that number,
and an item starting with `[ ]` or `[x]` an empty or a ticked box. An item indented under another
SHALL be one level deeper. Each typed line SHALL stay a line of its own. Clicking a box SHALL NOT
tick it.

#### Scenario: A checklist
- **WHEN** the user writes "- [ ] slides" and "- [x] room" on two lines of a new note and presses Escape
- **THEN** the note shows an empty box before "slides" and a ticked box before "room", and no brackets

#### Scenario: Bold and a heading
- **WHEN** the user writes "# Plan" and "ship **today**" on two lines of a new note and presses Escape
- **THEN** the note shows "Plan" larger and bold, and "ship today" with "today" bold, without the hash and the stars

### Requirement: The source while writing
While a note with Markdown on is open for writing, it SHALL show its text as typed, with the
marks, aligned left. When writing ends it SHALL show the formatted text again.

#### Scenario: Open a formatted note
- **WHEN** a note shows "today" in bold from "**today**" and the user clicks it with the note tool
- **THEN** the field shows "**today**", and after Escape the note shows "today" in bold again

### Requirement: Markdown switch
Every note SHALL have Markdown on or off. New notes SHALL have it on when the page loads. The
switch (where, see "Markdown switch in the inspector" in `inspector`) SHALL turn it on or off for the
selected notes, for the note that is open and, while the note tool is active, for the notes
placed next. A note with Markdown off SHALL show its text as typed. Notes that come from an
older malzeit SHALL have it off. Turning it on or off SHALL be one step of the undo history.

#### Scenario: Turn Markdown off for a note
- **WHEN** a note shows "today" in bold from "**today**", the user selects it and picks Plain in the inspector
- **THEN** the note shows "**today**" centred, and Ctrl+Z shows "today" in bold again

#### Scenario: Plain notes placed next
- **WHEN** the note tool is active, the user picks Plain in the inspector and writes "**a**" in a new note
- **THEN** the note shows "**a**" as typed

### Requirement: Markdown notes are aligned left
A note with Markdown on SHALL align its lines left inside its padding, list items indented by
their level and their wrapped lines under their text. Its body text SHALL be at most as large as
a plain note's; headings may be larger.

#### Scenario: A Markdown note is aligned left
- **WHEN** the user writes "a" and "longer line" on two lines of a new note and presses Escape
- **THEN** both lines start at the same distance from the note's left edge

## MODIFIED Requirements

### Requirement: Text fits the note
A note's text SHALL be centred in the note vertically, and horizontally when Markdown is off
(see "Markdown notes are aligned left"). It SHALL wrap at spaces to the note's width; a word
longer than a line SHALL be broken. The text SHALL be shown at the largest size, up to a fixed
maximum, at which all of it fits inside the note, also while it is being typed. No part of the
text SHALL reach outside the note.

#### Scenario: Short text
- **WHEN** a note with Markdown off holds the word "API"
- **THEN** the word is shown in the middle of the note at the maximum size

#### Scenario: Long text
- **WHEN** the user types a sentence of forty words into a note
- **THEN** the whole sentence is visible inside the note, in smaller letters than "API" in another note
