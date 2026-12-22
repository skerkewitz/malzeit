# text-tool Delta

## ADDED Requirements

### Requirement: Markdown in a text
A text with Markdown on SHALL show its text formatted as a note does (see "Marks inside a line",
"Headings and lists", "Links in a note", "Allowed addresses" and "Opening a link" in
`sticky-notes`), aligned left. Its lines SHALL break only where typed. While it is open for writing
it SHALL show its text as typed, with the keys of notes (see "Formatting keys while writing" and
"Lists continue on Enter" there). A text without marks, lists and links SHALL look the same with
Markdown on or off.

#### Scenario: A bold word in a text
- **WHEN** the user writes "ship **today**" with the text tool and presses Escape
- **THEN** the text shows "ship today" with "today" bold, without the stars

#### Scenario: A list in a text
- **WHEN** the user writes "- a" with the text tool, presses Enter and types "b"
- **THEN** the field shows "- a" and "- b" on two lines, and after Escape the text shows two bullets

### Requirement: Headings in a text
The size of a text with Markdown on SHALL be that of its body; headings SHALL be larger than it as in
a note. The text SHALL take up the room of its formatted lines for selecting, aligning and
connectors, and resizing it SHALL scale all of them.

#### Scenario: A heading in a text
- **WHEN** the user writes "# Plan" and "ship" on two lines of a text of size 24 and presses Escape
- **THEN** "Plan" is bold and larger than "ship", "ship" has the size 24, and the frame of the selected text encloses both lines

### Requirement: Markdown switch for texts
Every text SHALL have Markdown on or off. New texts, pasted ones included, SHALL have it on when the
page loads. The switch SHALL work as for shapes, which share it (see "Markdown switch for shapes" in
`shape-text`), and SHALL apply to a new text while it is being written. Texts that come from an older
malzeit SHALL have it off.

#### Scenario: Turn Markdown off for a text
- **WHEN** a text shows "today" in bold from "**today**", the user selects it and picks Plain in the inspector
- **THEN** the text shows "**today**", and Ctrl+Z shows "today" in bold again
