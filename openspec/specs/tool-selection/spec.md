# tool-selection Specification

## Purpose

Which drawing tool is active and how the user switches between them: with the toolbar or a
single key, so that switching costs no more than reaching for another pen.

## Requirements

### Requirement: Toolbar with the tools
The toolbar (`page-layout`) SHALL hold the switch of "Tool
selection lock", one button each for select, lasso, pen, highlighter, shape, connector, text, note, frame, eraser and laser pointer, the Mermaid
button (`mermaid-diagrams`) and the recognition switch (`shape-recognition`), and nothing else.
The pen, highlighter, shape and connector buttons SHALL have a small arrow that picks the tool. Each tool's button
SHALL show its key, look pressed while active, and name both on hover.

#### Scenario: Toolbar on load
- **WHEN** the page has loaded
- **THEN** the toolbar shows the eleven tools, the shape button shows a rectangle, the connector button an arrow, and the pen's button looks pressed

#### Scenario: Pick a tool with the mouse
- **WHEN** the user clicks the shape button
- **THEN** the shape tool is active with its chosen shape, and its button looks pressed

#### Scenario: Keys on the buttons
- **WHEN** the page has loaded
- **THEN** the shape's button shows "R", the connector's button "A" and the note's button "N"

#### Scenario: Only tools in the toolbar
- **WHEN** the page has loaded
- **THEN** the toolbar holds no colours, widths, fills, file, room or undo buttons

### Requirement: A key for each tool
Pressing `V`, `S`, `P`, `H`, `L`, `R`, `A`, `T`, `N`, `F`, `E` or `K` SHALL make select, lasso, pen, highlighter, the
connector with Line, shape, the connector with Arrow, text, note, frame, eraser or laser pointer the active tool; `R`
keeps the chosen shape. `O` SHALL make the shape tool active with the ellipse as its chosen
shape. The keys SHALL do nothing while the user writes in a text field
(see `page-layout`), while Ctrl, Alt or Meta is held, or while a drag is in
progress.

#### Scenario: Switch with a key
- **WHEN** the pen is active, the chosen shape is the rectangle, and the user presses `R`
- **THEN** the shape tool is active with the rectangle

#### Scenario: Ellipse by key
- **WHEN** the pen is active and the user presses `O`
- **THEN** the shape tool is active with the ellipse, and its button shows an ellipse

#### Scenario: R keeps the chosen shape
- **WHEN** the user picks the cylinder in the shape chooser, presses `P`, then `R`
- **THEN** the shape tool is active with the cylinder

#### Scenario: Line and arrow by key
- **WHEN** the pen is active and the user presses `L`, then `A`
- **THEN** the connector tool is active with Line and its button shows a line, then with Arrow and its button shows an arrow

#### Scenario: Note tool by key
- **WHEN** the pen is active and the user presses `N`
- **THEN** the note tool is active

#### Scenario: Select and lasso by key
- **WHEN** the pen is active and the user presses `V`, then `S`
- **THEN** the Select tool is active, then the Lasso tool

#### Scenario: Typing a letter in a text
- **WHEN** the user is writing a text on the board and types `r`
- **THEN** the letter goes into the text and the tool stays the text tool

#### Scenario: Frame tool by key
- **WHEN** the pen is active and the user presses `F`
- **THEN** the frame tool is active

#### Scenario: Highlighter by key
- **WHEN** the pen is active and the user presses `H`
- **THEN** the highlighter is active

#### Scenario: Laser pointer by key
- **WHEN** the pen is active and the user presses `K`
- **THEN** the laser pointer is active

### Requirement: The tool option bar
While the pen, the highlighter, the shape tool or the connector tool is active, the tool option bar SHALL show below the
toolbar with that tool's choices, picked with one click and the chosen ones pressed. It SHALL
show when the tool is picked, by click, key or the small arrow, and SHALL go away when another
tool is picked. The other tools have none.

#### Scenario: The tool option bar comes and goes
- **WHEN** the user presses R, then V
- **THEN** the tool option bar shows after R and is gone after V

#### Scenario: The arrow opens the tool option bar
- **WHEN** the tool selection lock is on, the select tool is active and the user clicks the small arrow beside the connector button
- **THEN** the connector tool is active and the tool option bar shows Line, Arrow, the three routes and the words for arrows

### Requirement: Diagram types in the tool option bar
The Mermaid button and its small arrow SHALL show the diagram types in the tool option bar, in the place of
the active tool's options: Flowchart, Mind map, Sequence, State, Class and Entity
relationship, each with its name. A click on a type SHALL insert a diagram of it (see
`mermaid-diagrams`) and close them. Opening them SHALL NOT change the active tool, and the
button SHALL look pressed while they are open.

#### Scenario: Open the diagram types
- **WHEN** the pen is active and the user clicks the Mermaid button
- **THEN** the tool option bar shows the six diagram types in place of the pen's choices, and the pen is still active

### Requirement: Close the diagram types
A second click on the Mermaid button, Escape, a press on the board and picking a tool SHALL close the
diagram types without inserting anything. The active tool's options SHALL then show again.

#### Scenario: Close the diagram types with Escape
- **WHEN** the diagram types are open in place of the pen's options and the user presses Escape
- **THEN** the pen's options show again and no diagram was added

### Requirement: Words in the tool option bar
Only while the tool selection lock is on, the tool option bar of the connector tool SHALL also hold the seven words of "Words for a
new arrow" (`connector-text`) and Own…, which does what Enter does there. They SHALL be grey and do nothing
while no words are offered. Their tooltips SHALL say what the word means and that an arrow starts at whoever
acts, or, while grey, what to do first. In a window too narrow for one line, the bar SHALL wrap and stay
inside the board's area.

#### Scenario: Grey until an arrow is drawn
- **WHEN** the tool selection lock is on, the user picks the connector tool and clicks "reads", and then draws an arrow between two rectangles
- **THEN** the first click changed nothing, and the words are no longer grey after the arrow

#### Scenario: What a word's tooltip says
- **WHEN** words are offered and the pointer rests on "reads"
- **THEN** the tooltip says "Gets data from what it points at" and "The arrow starts at whoever acts: Service reads Database"

#### Scenario: Own word from the tool option bar
- **WHEN** words are offered and the user clicks Own… and types "asks"
- **THEN** the arrow shows "asks", and the connector tool is still active

#### Scenario: A word by keyboard
- **WHEN** words are offered, and the user moves the focus to "writes" with Tab and presses Enter
- **THEN** the arrow shows "writes"

#### Scenario: The words in a narrow window
- **WHEN** the board's area is 480 pixels wide, the tool selection lock is on and the connector tool is active
- **THEN** all seven words and Own… are inside the board's area and can be clicked

### Requirement: Back to Select after use
While the tool selection lock is off, Select SHALL become the active tool, with only the new object selected,
after the shape, connector or frame tool added an object. After the lasso caught something, Select SHALL
become active and what it caught SHALL stay selected. A tool that made or caught nothing SHALL stay
active. The pen, the highlighter, the eraser and the laser pointer SHALL always stay active.

#### Scenario: Back to Select after a rectangle
- **WHEN** the user presses R, draws a rectangle and then drags its outline
- **THEN** Select became active with the rectangle selected and its quick bar shown, and the drag moved the rectangle

#### Scenario: Back to Select after a lasso
- **WHEN** the user presses S and draws a loop around a stroke
- **THEN** Select is active and the stroke is selected

#### Scenario: Nothing made
- **WHEN** the user clicks with the shape tool without dragging, or opens a text and presses Escape without typing
- **THEN** nothing is added and the tool is still active

#### Scenario: Pen and eraser stay
- **WHEN** the user draws a stroke with the pen and then erases it with the eraser
- **THEN** the pen was still active after the stroke, and the eraser is still active

#### Scenario: The highlighter stays
- **WHEN** the user draws a mark with the highlighter
- **THEN** the highlighter is still active, and nothing is selected

### Requirement: Back to Select after writing
While the tool selection lock is off, Select SHALL become the active tool when the user ends writing with the text
or note tool with Escape or a press on the board. After Escape only the text or note that was written SHALL be selected, after
a press what a click there selects, and on the empty board nothing. Moving the focus to a control SHALL NOT change the tool.

#### Scenario: A note, then Select
- **WHEN** the user places a note, types "hello" and presses Escape
- **THEN** Select is active, the note is selected, and there is no second note

#### Scenario: A new note, then another object
- **WHEN** the user places a note, types "a" and clicks the empty board, and does the same again but clicks a rectangle
- **THEN** Select is active both times, with nothing selected the first time and the rectangle the second, and no click placed a note

#### Scenario: A colour while writing
- **WHEN** the user writes with the text tool and types a colour into the picker's Hex field
- **THEN** the picker stays open, and the text tool is still active

### Requirement: Tool selection lock
The toolbar SHALL begin with a switch, Tool selection lock, that shows an open or a closed lock. A click
on it or `Q`, under the same conditions as the keys of the tools, SHALL switch it, without changing the
active tool. While it is on, every tool SHALL stay active after use, with its chosen shape and without
selecting what it made, until the user picks another or presses Escape. It SHALL be off at first, and the browser SHALL keep
the choice for the next visit.

#### Scenario: Several rectangles in a row
- **WHEN** the tool selection lock is on, the shape tool with the rectangle is active and the user draws a rectangle
- **THEN** the shape tool is still active, and the next drag draws another rectangle

#### Scenario: The tool selection lock keeps the tool
- **WHEN** the frame tool is active, the user clicks the tool selection lock and draws a frame
- **THEN** the switch shows a closed lock, and the frame tool is still active with nothing selected

#### Scenario: The tool selection lock after a reload
- **WHEN** the user presses Q and reloads the page
- **THEN** the tool selection lock is still on

### Requirement: Escape picks Select
When a tool other than Select is active and nothing before it in "The order in which things end" (`giving-up`) is left, Escape SHALL make
Select the active tool, whether the tool selection lock is on or off. The lock SHALL stay as it is.

#### Scenario: Put the tool down
- **WHEN** the shape tool is active, with the tool selection lock on or off, and the user presses Escape
- **THEN** Select is active, and the lock is as it was
