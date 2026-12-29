# formatted-text Specification

## Purpose

Bold words, headings, lists, checkboxes and links in the text of every object that holds one, written
as Markdown with keys that help.

## Requirements

### Requirement: Marks inside a line
The rules of this spec hold for every object that holds text: notes, shapes, texts and connectors.
With Markdown on, such an object SHALL show its text formatted once writing ends: `**bold**` and
`__bold__` bold, `*italic*` and `_italic_` italic, `~~struck~~` struck through, and
`` `code` `` in a monospaced font on a faint background, without the marks. A mark without its
partner, a mark inside code, an underscore inside a word and a mark after a backslash SHALL show
as typed.

#### Scenario: A star on its own
- **WHEN** the user writes "2 * 3" in a new note and presses Escape
- **THEN** the note shows "2 * 3" as typed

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

### Requirement: The source while writing
While an object with Markdown on is open for writing, it SHALL show its text as typed, with the
marks. When writing ends it SHALL show the formatted text again.

#### Scenario: Open a formatted note
- **WHEN** a note shows "today" in bold from "**today**" and the user clicks it with the note tool
- **THEN** the field shows "**today**", and after Escape the note shows "today" in bold again

### Requirement: Markdown switch
Every note, shape, text and connector SHALL have Markdown on or off, a connector for all its
texts. With it off, an object SHALL show its text as typed. The switch (where, see "Markdown switch in
the inspector" and "Text of shapes and texts in the inspector" in `inspector`) SHALL turn it on or off
for the selected objects, for the note that is open and for the new text being written, as one step of
the undo history. Objects that come from an older malzeit SHALL have it off.

#### Scenario: Turn Markdown off for a note
- **WHEN** a note shows "today" in bold from "**today**", the user selects it and picks Plain in the inspector
- **THEN** the note shows "**today**" centred, and Ctrl+Z shows "today" in bold again

#### Scenario: Turn Markdown off for a shape
- **WHEN** a rectangle shows "API" in bold from "**API**", the user selects it and picks Plain in the inspector
- **THEN** the rectangle shows "**API**", and Ctrl+Z shows "API" in bold again

#### Scenario: Turn Markdown off for a text
- **WHEN** a text shows "today" in bold from "**today**", the user selects it and picks Plain in the inspector
- **THEN** the text shows "**today**", and Ctrl+Z shows "today" in bold again

#### Scenario: Turn Markdown off for an arrow
- **WHEN** an arrow shows "reads" in bold from "**reads**", the user selects it and picks Plain in the inspector
- **THEN** the arrow shows "**reads**", and Ctrl+Z shows "reads" in bold again

### Requirement: Markdown for new objects
New objects, recognized and pasted ones included, SHALL have Markdown on when the page loads. The
switch SHALL also set what the objects made next get: notes have a setting of their own for that, and
shapes, texts and connectors share one. Picked for notes selected together with any of those, it SHALL set both.

#### Scenario: Plain notes placed next
- **WHEN** the note tool is active, the user picks Plain in the inspector and writes "**a**" in a new note
- **THEN** the note shows "**a**" as typed

#### Scenario: Plain shapes drawn next
- **WHEN** the shape tool is active, the user picks Plain in the inspector, draws a rectangle and writes "*a*" in it
- **THEN** the rectangle shows "*a*" as typed, and a new note still has Markdown on

#### Scenario: Plain for a note and a shape
- **WHEN** a note with Markdown on and a rectangle with it off are selected and the user picks Plain in the inspector
- **THEN** both show their text as typed, and Plain is pressed for the note tool and for the shape tool

### Requirement: Formatting keys while writing
While an object with Markdown on is open for writing, Ctrl+B and Ctrl+I (Cmd+B and Cmd+I on a Mac)
SHALL put the marks for bold, `**`, and italic, `*`, around the selected text, which stays
selected, and SHALL take them away when it has them already, inside or just outside the
selection. With nothing selected they SHALL put an empty pair of marks at the caret, the caret
between them. With Markdown off they SHALL NOT change the text.

#### Scenario: Bold a selected word
- **WHEN** the user writes "ship today" in a new note, selects "today" and presses Ctrl+B
- **THEN** the field shows "ship **today**" with "today" selected, and a second Ctrl+B shows "ship today" again

#### Scenario: Italic without a selection
- **WHEN** the user presses Ctrl+I in a new note and types "soon"
- **THEN** the field shows "*soon*"

#### Scenario: Formatting keys in a plain note
- **WHEN** the note tool is active, the user picks Plain in the inspector, writes "ship today" in a new note, selects "today" and presses Ctrl+B
- **THEN** the field still shows "ship today"

#### Scenario: Bold with a key in a shape
- **WHEN** the user writes "API" in a new rectangle, selects it and presses Ctrl+B
- **THEN** the field shows "**API**"

### Requirement: Formatting several lines
White space at the ends of the selection SHALL stay outside the marks the formatting keys put.
A selection over several lines SHALL be marked line by line, each line after its list marker or
heading hashes, and the keys SHALL take the marks away only when every marked line has them.

#### Scenario: Bold two items
- **WHEN** the user writes "- a" and "- b" on two lines of a new note, selects all of it and presses Ctrl+B
- **THEN** the field shows "- **a**" and "- **b**" on two lines

### Requirement: Lists continue on Enter
While an object with Markdown on is open for writing, Enter after the marker of a list item SHALL
start the next item on a new line with the same indent: the same bullet, the next number with
the same `.` or `)`, and an empty box after a box. The text after the caret SHALL move into the
new item. Enter in an item without text SHALL end the list: its marker goes and the line stays
empty. Shift+Enter, and Enter with Markdown off, SHALL start a plain line.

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

### Requirement: Links in formatted text
With Markdown on, `[text](address)` SHALL show "text" as a link to the address, and a
web address written out, starting with `http://`, `https://` or `www.`, SHALL be a link to itself,
`www.` addresses opened with `https://`. Punctuation at the end of a written-out address that
closes the sentence SHALL NOT belong to it. A link SHALL be underlined in the text's colour, also in
a heading or in bold. With Markdown off and while writing, addresses SHALL show as typed.

#### Scenario: A written-out address
- **WHEN** the user writes "see www.example.com." in a new note and presses Escape
- **THEN** "www.example.com" is underlined as a link to "https://www.example.com/", and the full stop is not

### Requirement: Allowed addresses
Only `http:`, `https:` and `mailto:` addresses and those of objects (see "Links on the board") SHALL become links, since
boards come from files and from other people. `[text](address)` with any other address, such as `javascript:`, `data:`
or `file:`, SHALL show as typed and SHALL NOT open.

#### Scenario: An address that is not allowed
- **WHEN** a note with Markdown on holds "[x](javascript:alert(1))"
- **THEN** the note shows "[x](javascript:alert(1))" as typed, with no link

### Requirement: Opening a link
With Select or Lasso active, Ctrl+click or Cmd+click on a link to a web or mail address SHALL open it in a new
tab, which cannot reach malzeit's page, and SHALL leave the selection and the board as they
were. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a link SHALL do what they do on the rest of the object. Resting the pointer on a link SHALL show a
tooltip with the address and the click that opens it, and a hand while Ctrl or Cmd is held.

#### Scenario: Open a link
- **WHEN** a note with Markdown on shows "plan" from "[plan](https://example.com/plan)", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab, and the selection does not change

#### Scenario: A click on a link selects the note
- **WHEN** a note shows the link "plan" and the user clicks "plan" without Ctrl or Cmd
- **THEN** the note is selected, and no tab opens

#### Scenario: The address of a link
- **WHEN** a note shows the link "plan" to "https://example.com/plan" and the user rests the pointer on "plan" with Select active
- **THEN** a tooltip shows "https://example.com/plan" and Ctrl+click, and the pointer is a hand once the user holds Ctrl

### Requirement: Ticking a box
With Select or Lasso active, Ctrl+click or Cmd+click on a box in a note, shape, text or connector with Markdown
on SHALL tick it, or untick a ticked one, without opening the object and without changing the
selection. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a box SHALL do what they do on the rest of the object.

#### Scenario: Tick a box
- **WHEN** a note shows an empty box before "slides", Select is active and the user Ctrl+clicks the box
- **THEN** the box is ticked, the note's text holds "- [x] slides", and the selection does not change

#### Scenario: Untick a box
- **WHEN** a note shows a ticked box before "room" and the user Ctrl+clicks the box
- **THEN** the box is empty

#### Scenario: A click on a box selects the note
- **WHEN** a note shows an empty box and the user clicks the box without Ctrl or Cmd
- **THEN** the note is selected, and the box stays empty

#### Scenario: Tick a box in a text
- **WHEN** a text shows an empty box before "slides", Select is active and the user rests the pointer on the box and Ctrl+clicks it
- **THEN** the tooltip "Tick" shows before the click, with a hand once Ctrl is held, and after it the box is ticked and the selection does not change

### Requirement: Which boxes can be ticked
A box in a locked object SHALL NOT be ticked; one in a grouped object SHALL. Of a connector, the
boxes in all three texts count (see "Links and boxes in a connector's texts" in `connector-text`).

#### Scenario: A box in a locked note
- **WHEN** a note with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

#### Scenario: A box in a locked text
- **WHEN** a text with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

### Requirement: What the pointer shows on a box
Resting the pointer on a box that can be ticked SHALL show a tooltip that says whether the click
ticks or unticks it, and which click that is, and a hand while Ctrl or Cmd is held.

#### Scenario: The tooltip of a box
- **WHEN** a note shows an empty box and the user rests the pointer on it with Select active
- **THEN** a tooltip shows "Tick" and Ctrl+click, and the pointer is a hand once the user holds Ctrl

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
A code block SHALL lie on one background as wide as the text's area, and in a text without
a width as wide as its widest line. The background SHALL be a faint shade of what is below it, and solid
for code in colours (see "Colours in a code block"). The code SHALL be aligned left also where the text is
centred or aligned right.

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

### Requirement: The font of code
Code in an object with a font SHALL be set in malzeit's own Mono, whatever the object's font. In an object without
one it SHALL be in the system's monospaced font.

#### Scenario: Code in an object with a font
- **WHEN** a note in Serif and a note without a font hold a code piece
- **THEN** the first shows it in malzeit's Mono and the second in the system's monospaced font

### Requirement: Colours in a code block
In a code block in a known language (see "Languages with colours") keywords, texts, numbers, comments,
annotations and the names in JSON SHALL show in a colour each. What a text holds in `${…}` SHALL have the
text's colour. Each colour SHALL have a contrast of at least 4.5 to 1 with the block's background.

#### Scenario: Gosu in colours
- **WHEN** a note shows a code block in `gosu` with the line `property get Name() : String { return "x" } // y`
- **THEN** "property", "get" and "return" have the colour of keywords, `"x"` that of texts and "// y" that of comments

#### Scenario: Colours on a dark note
- **WHEN** a dark note and a yellow note show the same code block in `java`
- **THEN** both show it on the same background in the same colours

### Requirement: Languages with colours
The word after the opening fence SHALL name the language, in small or capital letters: Gosu (`gosu`, `gs`),
Java (`java`), SQL (`sql`), JSON (`json`), JavaScript (`js`, `javascript`, `jsx`) and TypeScript (`ts`,
`typescript`, `tsx`). A block in another language, or without one, SHALL have no colours.

#### Scenario: Each language has colours
- **WHEN** a note shows a code block in each of `java`, `sql`, `json`, `js` and `ts`
- **THEN** each of them shows words in more than one colour

#### Scenario: An unknown language
- **WHEN** a note shows a code block in `sh` with the line `if true`
- **THEN** all of it has the colour of the note's text, on the faint background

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
right, and without one they SHALL be aligned left. In text that is centred or aligned right the table SHALL be centred as a whole.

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

### Requirement: Formatting keys in a table
While an object with Markdown on is open for writing, the formatting keys SHALL mark each selected cell of a table
on its own, and SHALL NOT change its pipes and its line of hyphens. Enter SHALL start a plain line there.

#### Scenario: Bold a row
- **WHEN** the user selects the row "| Anna | Export |" of a table in a note and presses Ctrl+B
- **THEN** the row reads "| **Anna** | **Export** |", and a second Ctrl+B takes the marks away

### Requirement: Long lines of code in a text
In a text with a width long lines of code SHALL wrap or be cut off at that width as in a note (see "Long lines of
code"). In a text without a width no line SHALL wrap or be cut off.

#### Scenario: Code in a text with a width
- **WHEN** a text with a width shows a line of code longer than that, and the user picks Cut off in the inspector
- **THEN** the line, which went on below before, is one line that ends at the edge of its background

### Requirement: Opening a link in Zen Mode
In Zen Mode (see `page-layout`) Ctrl+click or Cmd+click on a link SHALL open it as "Opening a link" says, whatever tool is active, and
the pointer SHALL be a hand over a link while Ctrl or Cmd is held. No tooltip SHALL show. A drag with Ctrl or Cmd held that starts on a link SHALL pan, and
a click on a box SHALL NOT tick it.

#### Scenario: Open a link in Zen Mode
- **WHEN** a note shows the link "plan", the pen is active, and the user switches Zen Mode on and Ctrl+clicks "plan"
- **THEN** the address opens in a new tab, and Zen Mode stays on

#### Scenario: A box in Zen Mode
- **WHEN** a note shows an empty box and the user Ctrl+clicks it in Zen Mode
- **THEN** the box stays empty

### Requirement: The size of headings
A heading with one, two or three `#` SHALL be larger than the text, the larger the fewer it has. One with four, five
or six SHALL be as large as the text.

#### Scenario: Small headings
- **WHEN** the user writes "### Plan", "#### Rooms" and "today" on three lines of a new note and presses Escape
- **THEN** "Plan" is larger than "today" and bold, and "Rooms" is bold and as large as "today"

### Requirement: Links and boxes at an angle
A link and the box of a list item in a shape or text at an angle SHALL be opened, ticked and named by the tooltip where they are on the board.

#### Scenario: Tick a box in a shape at an angle
- **WHEN** a shape at 90° has a checklist and the user presses Ctrl and clicks one of its boxes where it is on the board
- **THEN** the box is ticked

### Requirement: Weight and letter spacing in formatted text
In a formatted text with a weight, bold words, headings and the header of a table SHALL stay bold, and all the rest SHALL
have the weight. Its letter spacing SHALL hold for all of it but code, inline and in blocks.

#### Scenario: Bold in a semibold text
- **WHEN** a semibold text with a letter spacing of 10% reads "plain **bold** `code`" under a heading
- **THEN** "plain" is semibold, "bold" and the heading are bold, all three are spaced, and "code" has no letter spacing

### Requirement: Links on the board
With Markdown on, `[text](#…)` with the ID of an object after the hash, or the first eight characters of the ID, SHALL show "text" as a link
to that object on the same board. The name of an object SHALL NOT be an address. While writing and with Markdown off it SHALL show as typed.

#### Scenario: A link to an object
- **WHEN** the user writes "[Retro](#3f2a91bc)" in a new note and presses Escape, and a frame has an ID that starts with these characters
- **THEN** the note shows "Retro" underlined as a link

#### Scenario: A name is no address
- **WHEN** a note with Markdown on holds "[Retro](#Retro)" and a frame is named Retro
- **THEN** the note shows "[Retro](#Retro)" as typed, with no link

### Requirement: Going to an object by a link
Ctrl+click or Cmd+click on a link to an object SHALL move the view to it as to a hit of the search (see "The view goes to a hit" in
`board-search`), wherever a web link opens. It SHALL open no tab, and leave the selection, the board and the views of the others as they were. It SHALL end
following a person (see `presence`).

#### Scenario: Go to a frame
- **WHEN** a note shows a link to a frame far outside the window, Select is active and the user Ctrl+clicks the link
- **THEN** the frame is in sight at the same zoom, nothing is selected, the board has not changed and no tab opens

#### Scenario: Go to an object in Zen Mode
- **WHEN** a note shows a link to a shape outside the window, and the user switches Zen Mode on and Ctrl+clicks the link
- **THEN** the shape is in sight, and Zen Mode stays on

#### Scenario: Going to an object ends following
- **WHEN** Anna follows Stefan and Ctrl+clicks a link to an object
- **THEN** she follows him no more, and Stefan's view has not moved

### Requirement: Where a link on the board leads
Resting the pointer on a link to an object SHALL show a tooltip with the target's name and the click. The name SHALL be that of a frame, the
first line of the object's text, or else its kind.

#### Scenario: The target in the tooltip
- **WHEN** a note shows the link "topics" to a frame named "Retro" and the user rests the pointer on "topics" with Select active
- **THEN** a tooltip shows "Go to", "Retro" and Ctrl+click

### Requirement: Dead links
A link to an object that is not on the board SHALL be faint with a dashed line, its tooltip SHALL say that the object is not on this board, and
Ctrl+click on it SHALL do nothing. The link SHALL work again when the object is back.

#### Scenario: The target is deleted
- **WHEN** a note shows a link to a shape, the user deletes the shape, rests the pointer on the link and Ctrl+clicks it
- **THEN** the link is fainter than before, the tooltip says that the object is not on this board, and neither the view, the selection nor the board changes

#### Scenario: The target comes back
- **WHEN** the user then undoes the deletion and Ctrl+clicks the link
- **THEN** the shape is in sight
