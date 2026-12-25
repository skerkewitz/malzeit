# mermaid-diagrams Specification

## Purpose

Diagrams that are faster to type than to draw: Mermaid source text on the board, drawn as a
diagram that stays editable through its source.

## Requirements

### Requirement: Insert a diagram
The key `M` SHALL add a Mermaid diagram whose source is a flowchart from a box "Start" to a box
"End", centred under the pointer when it is over the board, otherwise in the middle of the board.
The new diagram SHALL be the only selected object, the Select tool SHALL become active, and the
source editor SHALL open. `M` SHALL do nothing while the user is typing, while Ctrl, Alt or Meta is
held, or during a drag.

#### Scenario: Insert with the key
- **WHEN** the pointer is over the board and the user presses `M`
- **THEN** a diagram of two boxes "Start" and "End" appears centred under the pointer, it is selected, and the source editor is open

#### Scenario: Typing an M
- **WHEN** the user is writing in a note and types `m`
- **THEN** the letter goes into the note and no diagram is added

### Requirement: The diagram follows its source
A Mermaid diagram SHALL show what Mermaid draws from its source, for every diagram type Mermaid
offers. A new diagram SHALL take the size Mermaid draws it at, one board unit per pixel. Until
a diagram is drawn, for instance while the code for its type loads, its area SHALL show as a
light grey box.

#### Scenario: A sequence diagram
- **WHEN** the user sets a diagram's source to a sequence diagram in which Alice sends "Hello" to Bob
- **THEN** the board shows Alice and Bob with an arrow labelled "Hello" between them

#### Scenario: A mind map
- **WHEN** the user sets a diagram's source to a mind map with the root "malzeit" and two branches
- **THEN** the board shows the mind map with "malzeit" and both branches

### Requirement: The look of diagrams
A diagram SHALL have one of three looks as a whole, for every diagram type: Board, malzeit's line colours with
light fills and dark text; Mermaid, the colours Mermaid's own website shows; and Plain, black lines and text on
white, with greys for parts told apart by colour, such as slices of a pie chart. Each SHALL use the board's font.
In Plain, Sankey, architecture and C4 diagrams MAY keep Mermaid's own colours.

#### Scenario: A flowchart box
- **WHEN** the user inserts a flowchart with the box "Start"
- **THEN** the box has a blue outline, a light blue inside and dark text in the board's font

#### Scenario: A diagram exported in its look
- **WHEN** the user exports a board with a flowchart in the look Board as SVG and as PNG
- **THEN** both show the boxes with their light blue inside

#### Scenario: Text that can be read
- **WHEN** a flowchart, a pie chart, a Gantt chart, a Git graph and a C4 diagram are drawn in the looks Board and Mermaid
- **THEN** every text has a contrast of at least 4.5 to 1 with what is behind it

### Requirement: Edit the source live
Changing the source in the inspector or in the source editor SHALL redraw the diagram on the
board no later than half a second after the user stops typing, without closing the editor or
leaving the text box.

#### Scenario: Add a box
- **WHEN** the source editor is open on a diagram "A --> B" and the user adds the line "B --> C" and waits
- **THEN** the board shows the boxes A, B and C while the editor is still open

### Requirement: Sources with errors
While a diagram's source cannot be drawn, the board SHALL keep showing its last drawing, and
the inspector and the source editor SHALL show Mermaid's error message, with the line where the
error is. A diagram that has never been drawn, such as one opened from a file with a broken
source, SHALL show a light grey box of its size with the words "Mermaid error".

#### Scenario: Half-typed line
- **WHEN** a diagram shows "A --> B" and the user types "B -->" on a new line and waits
- **THEN** the board still shows A and B, and the editor shows an error that names line 3

#### Scenario: Broken source in a file
- **WHEN** the user opens a file with a diagram whose source is "flowchart LR\n A -->"
- **THEN** the diagram's area shows a grey box with "Mermaid error", and the inspector shows the error once it is selected

### Requirement: Size follows the source
When a new source draws a diagram of a different size, the diagram SHALL keep its top left
corner and the scale it was resized to, and take the new drawing's size at that scale.

#### Scenario: Larger after a resize
- **WHEN** a diagram was resized to twice its drawn size and the user adds boxes so that Mermaid draws it 100 units wider
- **THEN** the diagram becomes 200 units wider on the board, with its top left corner where it was

### Requirement: Nothing from outside
A diagram SHALL NOT load anything from another host, run scripts or follow links, whatever its
source asks for, also when the source comes from a file, the clipboard or the browser's
storage.

#### Scenario: An image in a label
- **WHEN** a diagram's source has a label with an image from `http://example.com/x.png`
- **THEN** no request goes to example.com, and the diagram shows the label as text

### Requirement: Where the source editor opens
The source editor SHALL open beside the diagram when there is room, so that the diagram stays in
sight while its source is edited, and otherwise in the middle of the page. Besides the ways
named in "Source editor panel", Edit source in the quick bar (see `quick-bar`) SHALL open it too.

#### Scenario: Beside the diagram
- **WHEN** a diagram on the left half of the board is selected and the user clicks Edit source in its quick bar
- **THEN** the editor opens to the right of the diagram, and the diagram stays visible

#### Scenario: No room beside it
- **WHEN** a diagram fills most of the board and the user double-clicks it
- **THEN** the editor opens in the middle of the page

### Requirement: Insert a diagram of another type
A type picked among the diagram types of the tool option bar (see `tool-selection`) SHALL add a diagram with a short
example of that type as its source, placed and selected as with `M`. The source editor SHALL open,
for a mind map the mind map editor (see `mindmap-editor`). A new mind map SHALL have only the root
"Topic" and be coloured by depth.

#### Scenario: Insert a sequence diagram
- **WHEN** the user clicks the Mermaid button and then Sequence in the tool option bar
- **THEN** a sequence diagram appears in the middle of the board, it is selected, and the source editor is open

#### Scenario: Insert a mind map
- **WHEN** the user clicks the Mermaid button and then Mind map in the tool option bar
- **THEN** a mind map with only the root "Topic" appears in the middle of the board, coloured by depth, and the mind map editor is open with the root selected

### Requirement: The look of mind maps
A mind map SHALL be coloured by depth or by main branch, as its source asks; without that it SHALL be grey in Plain
and coloured by main branch in the other looks. It SHALL have malzeit's light colours with dark text, or the colours
its source sets. In Mermaid the colours SHALL be Mermaid's, as an outline with a light tint inside. The corners of a
rounded box SHALL be clearly round, those of a box square.

#### Scenario: A mind map without colours
- **WHEN** the board shows a mind map in Plain whose source does not say what to colour by
- **THEN** its nodes are grey

#### Scenario: A mind map in Board without colours
- **WHEN** the board shows a mind map in Board whose source does not say what to colour by
- **THEN** each main branch has one of malzeit's light colours

#### Scenario: A mind map with its own colours
- **WHEN** the user pastes a mind map whose settings colour by depth and set the root's colour to `#374151` with white text
- **THEN** the root is drawn in `#374151` with white text, and the levels without a colour in the settings have malzeit's

#### Scenario: Box and rounded box
- **WHEN** a mind map has a box and a rounded box
- **THEN** the box has square corners and the rounded box clearly round ones

### Requirement: Line numbers in the source editor
The source editor SHALL show the number of each line of the source to its left, counted from 1. A
line too long for the editor SHALL wrap and have its number at its first row. The line with the
cursor SHALL be marked, and so SHALL, in red, the line that Mermaid's error message names. The
source box in the inspector SHALL have neither numbers nor marks.

#### Scenario: Numbers beside the lines
- **WHEN** the source editor is open on a source of three lines and the user adds a fourth
- **THEN** the numbers 1 to 4 stand beside the lines, and line 4 is marked as the one with the cursor

#### Scenario: A long line
- **WHEN** the second of three lines is so long that it wraps
- **THEN** the number 2 stands at its first row and the number 3 at the line after its last row

#### Scenario: Find the line of an error
- **WHEN** Mermaid's message says "Error at line 3"
- **THEN** line 3 is marked in red, and the mark goes away once the source can be drawn

### Requirement: Colours in the source editor
The source editor SHALL show keywords, names, texts, arrows and brackets in a colour each, also in
a diagram inside another one. A source of a type Mermaid does not know SHALL be plain text. The
source box in the inspector SHALL stay plain text.

#### Scenario: A diagram inside another one
- **WHEN** the source is a flowchart that holds a sequence diagram
- **THEN** the keywords, names, texts and arrows of both have the same colours, and the brackets of the flowchart have theirs

#### Scenario: A source of an unknown type
- **WHEN** the user replaces the source with "hello" and "world" on two lines
- **THEN** both lines are plain text with the numbers 1 and 2

#### Scenario: Change the type
- **WHEN** the source editor is open on a flowchart and the user replaces its source with a pie chart
- **THEN** the pie chart's keywords and numbers are coloured

### Requirement: Change the look of diagrams
Choosing a look SHALL draw every selected diagram in it as one change, and leave the sources as they are. As with a
new source (see "Size follows the source"), a diagram SHALL keep its top left corner and its scale and take the size
Mermaid draws it at in the new look. A diagram whose source has an error SHALL keep its size. Locked diagrams SHALL
stay as they are. An open source editor SHALL stay open, and what is typed in it SHALL reach the board.

#### Scenario: Another look
- **WHEN** a diagram was resized to twice its drawn size and the user gives it the look Mermaid
- **THEN** it shows Mermaid's colours at twice the size Mermaid draws it at, with its top left corner where it was, and the same source

#### Scenario: The look of several diagrams
- **WHEN** a diagram in Board, one in Plain and a rectangle are selected, the user chooses Mermaid and then presses Ctrl+Z
- **THEN** both diagrams have the look Mermaid after the choice and their own looks again after the undo, and the rectangle never changes

#### Scenario: Another look while editing
- **WHEN** the user types in the source editor, at once chooses another look and types on
- **THEN** the editor stays open, the diagram has the new look and all that was typed, and each undo takes back one of the three steps

### Requirement: Colours of the source win over the look
A colour that the source of a diagram sets itself, in a style line, a class or its settings, SHALL be drawn as it is
written in every look. A look SHALL set only what the source leaves open.

#### Scenario: A style line wins
- **WHEN** a flowchart has the line `style A fill:#ff0000` and the user gives it each look in turn
- **THEN** the box A is filled with #ff0000 in all of them

#### Scenario: A colour of a Sankey node
- **WHEN** a Sankey diagram sets the colour of one node in its settings and has the look Board
- **THEN** that node has its own colour, and the others have the look's

### Requirement: The look of new and of older diagrams
A new diagram SHALL have the look Board, whether it is inserted, pasted as text, made from shapes or added by a
coding agent. A diagram saved without a look SHALL be Plain, as it was before looks existed.

#### Scenario: A diagram without a look
- **WHEN** the user opens a file of malzeit 0.11.0 with a flowchart
- **THEN** its boxes have a dark outline and a white inside, and it is saved again without a look

### Requirement: Source editor panel
The source editor SHALL open from the inspector's button, by double-clicking a diagram that is no
mind map, by Enter on it, and on inserting one. It SHALL hold the source with the cursor in it, show the error line,
and be movable by its title bar and resizable. Its Close button, Escape, a click on the board beside
the diagram and picking a tool, also the active one, SHALL close it. Only one editor SHALL be open at
a time; a double-click on another diagram SHALL switch to that one.

#### Scenario: Write in the editor
- **WHEN** the user double-clicks a diagram, types in the editor and presses Escape
- **THEN** the editor closes, the diagram shows the new source, and it is still selected

#### Scenario: Click beside the diagram
- **WHEN** the source editor is open and the user clicks an empty place of the board
- **THEN** the editor closes and the diagram has the source as typed

#### Scenario: Pick a tool while editing
- **WHEN** the source editor is open and the user clicks the pen button in the toolbar
- **THEN** the editor closes, the diagram has the source as typed, and the pen is active

#### Scenario: Edit another diagram
- **WHEN** the source editor is open and the user double-clicks another diagram
- **THEN** the one editor shows the source of that diagram, and the first diagram has the source as typed

#### Scenario: Resize the editor
- **WHEN** the user drags the editor's bottom right corner 200 pixels to the right
- **THEN** the editor and its text area are 200 pixels wider

### Requirement: The page while the source editor is open
The source editor SHALL float above the page without dimming it, and the page SHALL stay usable: the
board can be panned and zoomed, and the diagram moved. After a click on the diagram or on a button the
keys SHALL go on into the editor. No key pressed in the editor SHALL do what it does on the board.

#### Scenario: Look around while editing
- **WHEN** the source editor is open and the user zooms with the wheel, pans with the middle button and types on
- **THEN** the view changes, the editor stays open, and the letters go into the source

### Requirement: Typed text is never lost
Text of up to 50,000 characters typed into the source editor or the inspector's source box SHALL reach
the board whatever comes next, also when it comes before the pause after the last key is over. A copy of
the diagram SHALL have the source as typed. For a longer text see "A source that is too long".

#### Scenario: Save while editing
- **WHEN** the user types in the source editor and at once presses Ctrl+S
- **THEN** the file has the diagram with all that was typed

#### Scenario: Copy while editing
- **WHEN** the user types in the source editor and at once copies the diagram from the More menu
- **THEN** a pasted copy has all that was typed, and the editor is still open

#### Scenario: Move the diagram while editing
- **WHEN** the user types in the source editor and at once drags the diagram
- **THEN** the diagram moves and has all that was typed, and the editor is still open

#### Scenario: Close the page while editing
- **WHEN** the user types in the source editor and at once closes the page
- **THEN** the board that the browser kept, and in a room the board of the others, has all that was typed

#### Scenario: Leave the room while editing
- **WHEN** Anna types in the source editor in a room and at once goes to a new room
- **THEN** the board of the old room has all that she typed

### Requirement: The source editor closes with its edit
An action that ends the edit, such as undo, redo, inserting, saving, opening a file, exporting,
sharing, leaving a room or closing the page, SHALL close the source editor; it SHALL never stay open
without what is typed in it reaching the board. When the diagram is deleted, also by someone else in
the room, the editor SHALL close.

#### Scenario: Undo while editing
- **WHEN** the user types in the source editor and at once clicks Undo and then Redo
- **THEN** the editor closes, Undo gives the source from before the edit, and Redo gives all that was typed

#### Scenario: Delete while editing
- **WHEN** the user types in the source editor and at once clicks Delete in the quick bar, and then undoes
- **THEN** the editor closes, and the diagram comes back with all that was typed

#### Scenario: Someone deletes the diagram while it is edited
- **WHEN** Anna has the source editor open on a diagram and Stefan deletes the diagram
- **THEN** Anna's editor closes

### Requirement: Changes by others during an edit
While nothing was typed in the source editor, it SHALL show a source that someone else changes, and
closing it SHALL leave their change.

#### Scenario: Someone changes the source while the editor is open
- **WHEN** Anna has the source editor open without having typed, and Stefan changes the source
- **THEN** Anna's editor shows Stefan's source, and closing it leaves his source on both boards

### Requirement: From the drawing to the source
While the source editor is open, a click on a part of the diagram SHALL put the cursor at the place
in the source that draws the part, and bring that line into sight. A double-click on a part of a
diagram whose source editor it opens SHALL open the editor with the cursor there. A click a little
beside a line SHALL count as on it. This SHALL work for every diagram type for which Mermaid tells
the places in the source.

#### Scenario: Click a box
- **WHEN** the source editor is open on a flowchart and the user clicks one of its boxes
- **THEN** the cursor stands at the place in the source that gives the box its text

#### Scenario: Double-click an arrow
- **WHEN** the user double-clicks an arrow of a flowchart, or the word on it
- **THEN** the source editor opens with the cursor at the line of that arrow

#### Scenario: Click a part of another diagram type
- **WHEN** the source editor is open on a sequence, class, state or entity relationship diagram, a pie or a Gantt chart and the user clicks a message, a class, a state, an entity, a slice or a task
- **THEN** the cursor stands at the source of that part

### Requirement: A click where nothing is drawn
Where no source is found, a click SHALL leave the cursor where it is, and a double-click SHALL open
the editor with the cursor at the end.

#### Scenario: Click between the parts
- **WHEN** the source editor is open and the user clicks inside the diagram where nothing is drawn
- **THEN** the cursor stays where it was and the editor stays open

#### Scenario: Double-click between the parts
- **WHEN** the user double-clicks inside a diagram where nothing is drawn
- **THEN** the source editor opens with the cursor at the end of the source

### Requirement: The place a part leads to
For a box that is named in several places, the place in the source SHALL be the first one that gives
it a text or contents, or else the first one. A part of a diagram inside another one SHALL lead to the
box that holds it.

#### Scenario: Click a part of a diagram inside a box
- **WHEN** a box of a flowchart holds a sequence diagram and the user clicks one of its participants
- **THEN** the cursor stands at the place where the flowchart describes that box

### Requirement: Suggestions while typing
While the user types a keyword, an arrow or a name used in the diagram, the source editor SHALL list what begins
with the typed letters, each entry with a short explanation. No list SHALL open in labels, texts and comments,
after a space, or once the word is whole. The first entry SHALL be marked, except where names of the diagram are
offered, as the word may become a new name.

#### Scenario: Finish a keyword
- **WHEN** the user types `sub` on a new line of a flowchart and presses Enter
- **THEN** the list shows `subgraph` with its explanation, marked, and Enter puts it in place of `sub`

#### Scenario: A name used in the diagram
- **WHEN** a flowchart has a box `Alpha` and the user types `Beta --> Al`
- **THEN** the list offers `Alpha` without marking it: Tab takes it, and Enter begins a new line behind `Al`

#### Scenario: Inside a label
- **WHEN** the user types `A[sub st]` in a flowchart
- **THEN** no list opens for the words in the brackets

#### Scenario: After a space
- **WHEN** the user types `A --> ` in a flowchart, with a space at the end
- **THEN** no list is open

### Requirement: Take or leave a suggestion
The up and down arrows SHALL move the mark. Enter SHALL take the marked entry, Tab the marked or else the
first one, and a click the one clicked. Escape SHALL close the list and leave the editor open. A taken entry SHALL
belong to the same edit as the typing, and the undo of the text box SHALL take it back.

#### Scenario: Choose with the arrows
- **WHEN** the list shows `subgraph` and `style` and the user presses the down arrow and Tab
- **THEN** `style` is in the source

#### Scenario: Close the list alone
- **WHEN** the list is open and the user presses Escape twice
- **THEN** the first press closes the list and the second one the editor

#### Scenario: Click a suggestion
- **WHEN** the user clicks an entry of the list
- **THEN** it is in the source, and the next keys go on behind it

#### Scenario: Undo a suggestion
- **WHEN** the user takes `subgraph` for a typed `sub` and presses Ctrl+Z in the editor
- **THEN** the source has `sub` again

### Requirement: Ask for suggestions
Ctrl+Space and the button Suggest SHALL list everything that can stand at the cursor, the first entry marked.
Behind the name of a flowchart's box that SHALL include the brackets for its shapes. Where nothing is known, the
editor SHALL say so.

#### Scenario: Brackets for a box
- **WHEN** the cursor stands behind the box `Bus` of a flowchart and the user presses Ctrl+Space
- **THEN** the list offers `Bus[Bus]`, `Bus(Bus)`, `Bus{Bus}` and the other shapes, each with its name

#### Scenario: Ask with the button
- **WHEN** the cursor is on a new line of a flowchart and the user clicks Suggest
- **THEN** the list offers the keywords that begin a line and the names used in the diagram

#### Scenario: Nothing to suggest
- **WHEN** the cursor is in a label and the user presses Ctrl+Space
- **THEN** "No suggestions here" shows until the next key

### Requirement: Examples for an empty source
In an empty source the editor SHALL list diagram types, found by their keyword or their name. Taking one SHALL
put a small example of that type into the source. When the source goes on below its first line, only the
first line of the example SHALL be put in.

#### Scenario: Empty the source
- **WHEN** the user deletes the whole source, types `pi` and presses Enter
- **THEN** the list shows the types when the source is empty, then the pie chart alone, and the source is an example of a pie chart

### Requirement: The place of the suggestions
The list SHALL open below the word it is for, or above it when there is more room, and SHALL lie inside the
window. It SHALL close when the cursor moves elsewhere or the text box loses the focus.

#### Scenario: At the edge of the window
- **WHEN** the editor is at the lower right corner of the window and the user asks for suggestions
- **THEN** the whole list is inside the window and does not cover the cursor's line

#### Scenario: In a wrapped line
- **WHEN** the user types in the last row of a line that wraps
- **THEN** the list opens at the typed word in that row

### Requirement: Suggestions for screen readers
The list SHALL be a listbox that the text box refers to, with the marked entry as its active one. The number of
entries SHALL be announced when the list opens.

#### Scenario: Heard by a screen reader
- **WHEN** the list opens with two entries
- **THEN** "2 suggestions" is announced with the key that takes one, and the text box points to the marked entry

### Requirement: A new diagram that is ready late
When the user went on before a new diagram was ready, it SHALL be added as "What is ready late" in `clipboard` says,
and no editor SHALL open for it.

#### Scenario: Write while a new diagram is on its way
- **WHEN** the user presses `M`, opens a new note at once and types while the diagram arrives
- **THEN** the note has everything that was typed, the diagram has its starter source, and no source editor opens

#### Scenario: Draw while a new diagram is on its way
- **WHEN** the user presses `M` and is drawing a stroke when the diagram is ready
- **THEN** the diagram is added when the stroke ends, the pen stays active, and no source editor opens

### Requirement: A source that is too long
A source SHALL have at most 50,000 characters. As soon as the text in the source editor or in the inspector's source box
is longer, the editor SHALL say so with the limit and the present length, and keep the text; the diagram SHALL keep its last
source that fits.

#### Scenario: Paste a source that is too long
- **WHEN** the user pastes a source of 53,000 characters into the source editor and then shortens it
- **THEN** the editor names 53,000 and 50,000 at once and keeps the text, the diagram stays as it was, and the shortened source reaches the board

### Requirement: What becomes of a source that is too long
When the source editor closes on a text that is too long, or another object is selected after one was typed in the inspector, a
message SHALL say what the diagram kept. The text SHALL be there again when the source is opened next, as long as the page is
open; a mind map SHALL open in the source editor then, as one with an error does. Discard SHALL drop the text and show the
diagram's source.

#### Scenario: Close the editor on a source that is too long
- **WHEN** the source editor has a text that is too long and the user presses Escape or clicks beside the diagram, and then opens the editor again
- **THEN** a message says that the diagram keeps its last source that fits, and the editor has the long text and says that it is too long

#### Scenario: Discard a source that is too long
- **WHEN** the source editor has a text that is too long and the user clicks Discard
- **THEN** the editor shows the diagram's source, and closing it shows no message

#### Scenario: A source that is too long in the inspector
- **WHEN** the user pastes a source that is too long into the inspector, clicks the empty board and selects the diagram again
- **THEN** the inspector says that it is too long, a message says what the diagram kept, and the inspector has the long text again

#### Scenario: Someone changes the source while mine is too long
- **WHEN** Anna has a text that is too long in the source editor and Stefan changes the source
- **THEN** Anna's editor keeps her text, and Discard shows Stefan's source
