# sticky-notes Specification

## Purpose

Collecting ideas on the board as short notes: one thought per coloured square, quick to place
and easy to tell apart from the sketch around them.

## Requirements

### Requirement: Click to place a note
With the note tool, a click on the canvas where there is no note SHALL place a square note,
200 canvas units on each side, centred on the pointer, in the selected note colour, and open
it for writing.

#### Scenario: Place a note
- **WHEN** the note tool is active and the user clicks on an empty spot
- **THEN** a yellow square note appears centred on that spot, and what the user types appears in it

### Requirement: Several lines in a note
Enter SHALL start a new line in the note's text.

#### Scenario: Two lines
- **WHEN** the user types "one", presses Enter and types "two" in a note
- **THEN** the note shows "one" and "two" on two lines

### Requirement: Finish writing a note
Escape, or a click on the canvas outside the note, SHALL finish writing. The click that
finishes a note SHALL NOT place a new one. A note SHALL stay on the board when its text is
empty.

#### Scenario: Click outside
- **WHEN** the user is writing in a note and clicks elsewhere on the canvas
- **THEN** writing ends, the note keeps its text, and no new note appears

#### Scenario: Empty note
- **WHEN** the user places a note and presses Escape without typing
- **THEN** the empty note stays on the board

### Requirement: Change a note
With the note tool, a click on a note SHALL open it for writing, with the caret at the end of
its text.

#### Scenario: Fix a typo
- **WHEN** the note tool is active and the user clicks on the note "APi"
- **THEN** the note opens with "APi" in it, and after changing it to "API" and pressing Escape the note shows "API"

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

### Requirement: Note colours
malzeit SHALL offer six note colours in place of the line colours while the note tool is active
and while only notes are selected (where, see "Style in the inspector" in `inspector` and "What
the quick bar holds" in `quick-bar`): yellow `#ffec99`, orange `#ffd8a8`, pink `#fcc2d7`, purple
`#d0bfff`, blue `#a5d8ff` and green `#b2f2bb`. Yellow SHALL be selected when the page loads. No
widths SHALL be offered for notes. The text in a note SHALL be dark (`#1e1e1e`) in every note
colour.

#### Scenario: Pick a note colour
- **WHEN** the note tool is active and the user clicks pink in the inspector, then places a note
- **THEN** the note is pink

#### Scenario: Back to the pen
- **WHEN** red is the line colour, the user picks the note tool and pink, then picks the pen
- **THEN** the inspector shows the line colours with red selected, and the pen draws in red

### Requirement: Recolour the open note
While a note is open for writing, picking a note colour SHALL change the colour of that note.

#### Scenario: Recolour a note
- **WHEN** the user clicks on a yellow note with the note tool and then picks blue in the inspector
- **THEN** the note turns blue, and stays blue after writing ends

### Requirement: Notes are filled
A note SHALL cover what was drawn before it in the area it takes up. What is drawn after it
SHALL show on top of it.

#### Scenario: Stroke across a note
- **WHEN** the user places a note and then draws a stroke across it with the pen
- **THEN** the stroke is visible on the note

#### Scenario: Note over a stroke
- **WHEN** the user draws a short stroke and then places a note over it
- **THEN** the stroke is hidden under the note

### Requirement: Notes belong to the canvas
Notes and their text SHALL stay at their place on the canvas and scale with the zoom, also
while a note is open for writing.

#### Scenario: Zoom while writing in a note
- **WHEN** the user is writing in a note and turns the wheel
- **THEN** the view zooms, and the note and its text stay over the same place on the canvas at the new size

### Requirement: Notes and kept proportions
A new note SHALL NOT keep its proportions, so that it can be resized freely as before. A note
whose Keep proportions is switched on (see `inspector`) SHALL keep them (see "Keep proportions"
in `move-and-resize`).

#### Scenario: A square note stays square
- **WHEN** a note that keeps its proportions is selected and the user drags its bottom right handle 100 pixels right
- **THEN** the note is still square, and its text fits it again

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
SHALL be one level deeper. Each typed line SHALL stay a line of its own.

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

### Requirement: Links in a note
In a note with Markdown on, `[text](address)` SHALL show "text" as a link to the address, and a
web address written out, starting with `http://`, `https://` or `www.`, SHALL be a link to itself,
`www.` addresses opened with `https://`. Punctuation at the end of a written-out address that
closes the sentence SHALL NOT belong to it. A link SHALL be underlined in the note's text
colour, also in a heading or in bold. Plain notes and notes open for writing SHALL show
addresses as typed.

#### Scenario: A written-out address
- **WHEN** the user writes "see www.example.com." in a new note and presses Escape
- **THEN** "www.example.com" is underlined as a link to "https://www.example.com/", and the full stop is not

### Requirement: Allowed addresses
Only `http:`, `https:` and `mailto:` addresses SHALL become links, since boards come from files
and from other people. `[text](address)` with any other address, such as `javascript:`, `data:`
or `file:`, SHALL show as typed and SHALL NOT open.

#### Scenario: An address that is not allowed
- **WHEN** a note with Markdown on holds "[x](javascript:alert(1))"
- **THEN** the note shows "[x](javascript:alert(1))" as typed, with no link

### Requirement: Opening a link
With Select or Lasso active, Ctrl+click or Cmd+click on a link SHALL open its address in a new
tab, which cannot reach malzeit's page, and SHALL leave the selection and the board as they
were. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a link SHALL do what they do on the rest of the note. Resting the pointer on a link SHALL show a
hand and a tooltip with the address and the click that opens it.

#### Scenario: Open a link
- **WHEN** a note with Markdown on shows "plan" from "[plan](https://example.com/plan)", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab, and the selection does not change

#### Scenario: A click on a link selects the note
- **WHEN** a note shows the link "plan" and the user clicks "plan" without Ctrl or Cmd
- **THEN** the note is selected, and no tab opens

#### Scenario: The address of a link
- **WHEN** a note shows the link "plan" to "https://example.com/plan" and the user rests the pointer on "plan" with Select active
- **THEN** the pointer is a hand, and a tooltip shows "https://example.com/plan" and Ctrl+click

### Requirement: Ticking a box
With Select or Lasso active, Ctrl+click or Cmd+click on a box in a note with Markdown on SHALL
tick it, or untick a ticked one, without opening the note and without changing the selection. Both
keys SHALL count on every system. A click without them, a drag and a double-click on a box SHALL
do what they do on the rest of the note. A box in a locked note SHALL NOT be ticked; one in a
grouped note SHALL.

#### Scenario: Tick a box
- **WHEN** a note shows an empty box before "slides", Select is active and the user Ctrl+clicks the box
- **THEN** the box is ticked, the note's text holds "- [x] slides", and the selection does not change

#### Scenario: Untick a box
- **WHEN** a note shows a ticked box before "room" and the user Ctrl+clicks the box
- **THEN** the box is empty

#### Scenario: A click on a box selects the note
- **WHEN** a note shows an empty box and the user clicks the box without Ctrl or Cmd
- **THEN** the note is selected, and the box stays empty

#### Scenario: A box in a locked note
- **WHEN** a note with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

### Requirement: What the pointer shows on a box
Resting the pointer on a box that can be ticked SHALL show a hand and a tooltip that says whether
the click ticks or unticks it, and which click that is.

#### Scenario: The tooltip of a box
- **WHEN** a note shows an empty box and the user rests the pointer on it with Select active
- **THEN** the pointer is a hand, and a tooltip shows "Tick" and Ctrl+click
