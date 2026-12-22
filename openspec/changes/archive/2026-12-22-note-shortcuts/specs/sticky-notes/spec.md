## ADDED Requirements

### Requirement: Formatting keys while writing
While a note with Markdown on is open for writing, Ctrl+B and Ctrl+I (Cmd+B and Cmd+I on a Mac)
SHALL put the marks for bold, `**`, and italic, `*`, around the selected text, which stays
selected, and SHALL take them away when it has them already, inside or just outside the
selection. With nothing selected they SHALL put an empty pair of marks at the caret, the caret
between them. In a note with Markdown off they SHALL NOT change the text.

#### Scenario: Bold a selected word
- **WHEN** the user writes "ship today" in a new note, selects "today" and presses Ctrl+B
- **THEN** the field shows "ship **today**" with "today" selected, and a second Ctrl+B shows "ship today" again

#### Scenario: Italic without a selection
- **WHEN** the user presses Ctrl+I in a new note and types "soon"
- **THEN** the field shows "*soon*"

#### Scenario: Formatting keys in a plain note
- **WHEN** the note tool is active, the user picks Plain in the inspector, writes "ship today" in a new note, selects "today" and presses Ctrl+B
- **THEN** the field still shows "ship today"

### Requirement: Formatting several lines
White space at the ends of the selection SHALL stay outside the marks the formatting keys put.
A selection over several lines SHALL be marked line by line, each line after its list marker or
heading hashes, and the keys SHALL take the marks away only when every marked line has them.

#### Scenario: Bold two items
- **WHEN** the user writes "- a" and "- b" on two lines of a new note, selects all of it and presses Ctrl+B
- **THEN** the field shows "- **a**" and "- **b**" on two lines

### Requirement: Lists continue on Enter
While a note with Markdown on is open for writing, Enter after the marker of a list item SHALL
start the next item on a new line with the same indent: the same bullet, the next number with
the same `.` or `)`, and an empty box after a box. The text after the caret SHALL move into the
new item. Enter in an item without text SHALL end the list: its marker goes and the line stays
empty. Shift+Enter, and Enter in a note with Markdown off, SHALL start a plain line.

#### Scenario: The next item of a checklist
- **WHEN** the user writes "- [x] slides" in a new note and presses Enter
- **THEN** the field shows "- [x] slides" and "- [ ] " on the next line, with the caret at its end

#### Scenario: The next number
- **WHEN** the user writes "1. agenda" in a new note, presses Enter and types "notes"
- **THEN** the field shows "1. agenda" and "2. notes" on two lines

#### Scenario: An empty item ends the list
- **WHEN** the user writes "- a" in a new note, presses Enter twice and types "b"
- **THEN** the field shows "- a" and "b" on two lines

### Requirement: Writing keys are one undo step
Each use of a formatting key and each Enter that continues or ends a list SHALL be one step of
the field's own undo where the browser keeps one (see "Keys go into a focused text field" in
`page-layout`).

#### Scenario: Undo a formatting key
- **WHEN** the user writes "ship today" in a new note, selects "today", presses Ctrl+B and then Ctrl+Z
- **THEN** the field shows "ship today"
