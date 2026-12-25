# connector-text Specification

## Purpose

Texts on lines and arrows, one on the line and one at each end, so that a connection says what it
means and keeps its words when the boxes move.

## Requirements

### Requirement: Three texts of a connector
A connector SHALL be able to carry a text on its line, one at its start and one at its end, each
optional and each written on its own. Writing SHALL end as for a shape: Escape or a click elsewhere,
with Enter starting a new line; the tool SHALL stay Select. A text of only spaces and line breaks
SHALL NOT be kept.

#### Scenario: Label an arrow
- **WHEN** the Select tool is active, the user double-clicks the middle of an arrow, types "reads" and presses Escape
- **THEN** the arrow shows "reads" in the middle of its line, and the Select tool is still active

#### Scenario: Texts at both ends
- **WHEN** the user double-clicks an arrow 300 pixels long near its start and types "1", and then near its end and types "n"
- **THEN** the arrow shows "1" at its start and "n" at its end, and nothing in its middle

#### Scenario: Clear a connector's text
- **WHEN** the user double-clicks the text "reads" of an arrow, deletes it, types two spaces and presses Escape
- **THEN** the arrow has no text and its line has no gap

### Requirement: Which text a double-click opens
With the Select tool, a double-click on one of a connector's texts SHALL open that text for writing,
with the caret at its end. A double-click on the line SHALL open the text of an end within 48 screen
pixels of that end along the line, but within no more than a quarter of the line, and the text on the
line anywhere else. The More menu names each of the three (see "The More menu" in `quick-bar`).

#### Scenario: The middle of a short arrow
- **WHEN** the user double-clicks the middle of an arrow 60 pixels long and types "no"
- **THEN** "no" is the text on the line, not that of an end

#### Scenario: Change a text at an end
- **WHEN** an arrow shows "1" at its start, and the user double-clicks the "1", types "0" and presses Escape
- **THEN** the arrow shows "10" at its start

### Requirement: What a double-click on a connector finds
A double-click on a connector's text SHALL open it also where the text lies over another object, if
the connector is the topmost there. Elsewhere on the line, a note, text, diagram or the outline or
fill of a shape at that place SHALL open instead, and the connector SHALL come before the inside of a
shape without a fill.

#### Scenario: An arrow inside an outlined shape
- **WHEN** an arrow runs inside a large rectangle without a fill, and the user double-clicks the arrow's middle and types "calls"
- **THEN** the arrow shows "calls" and the rectangle has no text

#### Scenario: An arrow over a note
- **WHEN** an arrow without a text runs across a note and the user double-clicks the arrow where it lies on the note
- **THEN** the note opens for writing

### Requirement: The text on the line lies in a gap
The line SHALL have a gap around the text on it, for straight, elbow and curved connectors, so that
the line does not run through the letters and what lies behind the connector shows in the gap. Some of
the line SHALL stay visible between the gap and each end: a text that would come too close to an end
or its head SHALL move along the line as far as needed. On a connector too short for that, the line
SHALL have no gap and the text SHALL stand beside it.

#### Scenario: A gap in the line
- **WHEN** a horizontal arrow 300 pixels long carries "reads" on its line
- **THEN** nothing of the line is drawn just left and right of the word, and the line is drawn further out on both sides

#### Scenario: An arrow too short for a gap
- **WHEN** an arrow 60 pixels long carries "depends on" on its line
- **THEN** the whole arrow is drawn, and the text stands beside it

#### Scenario: A text on an elbow and on a curve
- **WHEN** an arrow with the text "yes" is changed to an elbow and then to a curve
- **THEN** "yes" lies in a gap of the line each time

### Requirement: Texts at the ends stand beside the line
The text at an end SHALL stand beside the line near that end, without a gap in the line, clear of the
arrow head and of the object the end sticks to (of its outline only, where the end is drawn at its place inside), above a horizontal line and to the right of a
vertical one where there is room.

#### Scenario: Clear of the box and the head
- **WHEN** an arrow between two rectangles carries "1" at its start and "n" at its end
- **THEN** "1" and "n" stand above the line, outside both rectangles, and "n" does not touch the head

#### Scenario: Beside an end inside an object
- **WHEN** an arrow is drawn to its place well inside a large rectangle and carries "here" at its end
- **THEN** "here" stands beside the line near the head, inside the rectangle

### Requirement: Texts follow the connector
The texts of a connector SHALL stay with it when it is moved, bent, rerouted or resized, and when its
ends follow the objects they stick to: the text on the line keeps its share of the way along the line,
and the text at an end stays at that end, also when the end is moved or stuck to another object.

#### Scenario: Move a box with a labelled arrow
- **WHEN** an arrow with the text "reads" runs between two rectangles and the user moves one of them 200 pixels down
- **THEN** "reads" lies in the middle of the arrow's new way

#### Scenario: Stick a labelled end elsewhere
- **WHEN** an arrow with "n" at its end is stuck to a rectangle and the user drags that end onto another rectangle
- **THEN** "n" stands beside the arrow's end at the other rectangle

### Requirement: Slide the text along the line
Dragging the text on the line of a connector that is selected alone SHALL slide the text along the
line, also when that press selected it. Within 6 screen pixels of the middle the text SHALL go to the
middle, unless Ctrl (Cmd on a Mac) is held. Dragging the line itself SHALL do what it does without a
text.

#### Scenario: Slide the text
- **WHEN** the user drags the text of a free arrow 300 pixels long 80 pixels towards the arrow's end and 30 pixels aside
- **THEN** the text lies on the line 80 pixels nearer to the end, and the arrow is where it was

#### Scenario: Slide the text back to the middle
- **WHEN** a text has been slid along its arrow and the user drags it to 3 pixels from the middle
- **THEN** the text lies in the middle of the line

### Requirement: How a connector's texts look
A connector's texts SHALL be drawn in its colour, centred, in one size for all three, from 4 to
400 board units, chosen as `drawing-style` says. New connectors SHALL have 16, or the size
picked last for a connector. Lines SHALL wrap at spaces at a width of 12.5 times the size, and a word longer than that SHALL be broken.

#### Scenario: Colour and size of a connector's text
- **WHEN** an arrow with the text "reads" is selected and the user picks blue and the text size 36
- **THEN** "reads" is blue and 36 units high

#### Scenario: A long text on a line
- **WHEN** the user writes a sentence of twenty words on an arrow
- **THEN** the text wraps onto several lines, none wider than 200 units

### Requirement: Markdown in a connector's texts
A connector with Markdown on SHALL show its texts formatted as `formatted-text` says, laid out as in a
centred shape (see "Lists in a centred shape" in `shape-text`). A text without marks, lists and links
SHALL look the same with Markdown on or off. A text that is only the mark of a list item, such as "*", SHALL show
as typed.

#### Scenario: A bold word on an arrow
- **WHEN** the user writes "**reads**" on a new arrow and presses Escape
- **THEN** the arrow shows "reads" in bold, without the stars

#### Scenario: A star at an end
- **WHEN** the user writes "*" as the text at the end of a new arrow
- **THEN** the arrow shows "*" at its end, not a bullet

### Requirement: Links and boxes in a connector's texts
A link in a connector's text SHALL open as any other (see "Opening a link" in `formatted-text`).
A checklist's box in each of a connector's three texts SHALL be ticked and unticked as in a note, and the pointer
SHALL show the same on it (see "Ticking a box" in `formatted-text`). A tick SHALL change only the text it is in.

#### Scenario: A link on an arrow
- **WHEN** an arrow shows "plan" from "[plan](https://example.com/plan)" on its line, Select is active and the user Ctrl+clicks "plan"
- **THEN** a new tab opens with that address

#### Scenario: A box on an arrow
- **WHEN** an arrow's text is "- [ ] slides" and the user Ctrl+clicks the box
- **THEN** the box is ticked, the arrow's text holds "- [x] slides", and the selection does not change

#### Scenario: A box on a locked arrow
- **WHEN** an arrow with the text "- [ ] slides" is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

### Requirement: Words for a new arrow
While the tool selection lock is on, malzeit SHALL offer the words yes, no, calls, reads, writes, sends and depends
on for a new connector with a head whose ends both stick to objects (see "Words in the connector tool's
tool option bar" in `tool-selection`). Picking one SHALL make it the text on the arrow's line, as one change of its own,
and the tool SHALL stay active. Other new connectors SHALL get no offer. Others in a room SHALL see the word
and not the offer.

#### Scenario: Pick a word
- **WHEN** the tool selection lock is on and the user draws an arrow from one rectangle to another and clicks "reads"
- **THEN** the arrow shows "reads" on its line, the connector tool is still active, and Ctrl+Z takes away the word and leaves the arrow

#### Scenario: Several arrows in a row
- **WHEN** the tool selection lock is on and the user draws three arrows between rectangles, one after the other, without picking a word
- **THEN** the board has three arrows without a text, and a click on "calls" then labels only the third

#### Scenario: Arrows and lines without an offer
- **WHEN** the user draws an arrow that ends on the empty board, and then a line without a head between two rectangles
- **THEN** no words are offered after either

#### Scenario: A word in a room
- **WHEN** Anna, with the tool selection lock on, draws an arrow between two rectangles in a room and picks "sends"
- **THEN** Ben's board shows the arrow with "sends", and Ben was offered no words

### Requirement: When the offer ends
The offer SHALL last until the user presses on the board with the tool, picks a word, presses Escape or
picks another tool, or until the arrow is gone. It SHALL NOT end by time.

#### Scenario: Escape ends the offer
- **WHEN** words are offered for a new arrow and the user presses Escape
- **THEN** no words are offered, and the arrow has no text

#### Scenario: Undo the arrow
- **WHEN** words are offered for a new arrow and the user presses Ctrl+Z
- **THEN** the arrow is gone and no words are offered

#### Scenario: Another tool ends the offer
- **WHEN** words are offered for a new arrow and the user presses `R`, then `A`
- **THEN** the shape tool was picked, and no words are offered

### Requirement: A word of one's own
While words are offered, Enter SHALL open the text on the arrow's line for writing, and letters SHALL stay
the keys of the tools. The connector tool SHALL stay active, and the next press on the board SHALL end
writing and start the next connector.

#### Scenario: Write a word of one's own
- **WHEN** the user draws an arrow between two rectangles, presses Enter, types "asks" and then drags from one rectangle to a third
- **THEN** the first arrow shows "asks", and a second arrow is drawn

### Requirement: Words for a new arrow without the tool option bar
While the tool selection lock is off, a new connector is selected once it is drawn (see "Back to Select after use" in
`tool-selection`), and its quick bar SHALL offer the same words under Word.

#### Scenario: Word for a new arrow
- **WHEN** the tool selection lock is off, and the user draws an arrow between two rectangles and picks "reads" under Word in the quick bar
- **THEN** the arrow shows "reads" on its line

### Requirement: A drag on a text at an end
A drag that starts on a text at the start or end of a connector SHALL neither move that text along the line nor bend
the connector. When no end of the connector sticks, it SHALL move the connector as a whole. When one does, it SHALL
change nothing, and the pointer over the text SHALL be the plain arrow while the connector is selected alone. A handle
in reach goes first (see `move-and-resize`).

#### Scenario: Drag a text at an end
- **WHEN** an arrow between two rectangles carries "one" at its start, and the user selects the arrow and drags "one" 80 pixels up
- **THEN** the arrow runs as before, without a control point, "one" is where it was, and the pointer over "one" was the plain arrow

#### Scenario: Drag a text at an end of a free arrow
- **WHEN** an arrow whose ends stick to nothing carries "one" at its start, and the user drags "one" 90 pixels down
- **THEN** the whole arrow is 90 pixels lower
