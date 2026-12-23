## MODIFIED Requirements

### Requirement: Toolbar with the tools
The toolbar (see "The controls around the board" in `page-layout`) SHALL hold the switch of "Keep the
tool", one button each for select, lasso, pen, shape, connector, text, note, frame and eraser, the Mermaid
button (`mermaid-diagrams`) and the recognition switch (`shape-recognition`), and nothing else.
The pen, shape and connector buttons SHALL have a small arrow that picks the tool. Each tool's
button SHALL show its key, look pressed while active, and name its tool and key on hover.

#### Scenario: Toolbar on load
- **WHEN** the page has loaded
- **THEN** the toolbar shows the nine tools, the shape button shows a rectangle, the connector button an arrow, and the pen's button looks pressed

#### Scenario: Pick a tool with the mouse
- **WHEN** the user clicks the shape button
- **THEN** the shape tool is active with its chosen shape, and its button looks pressed

#### Scenario: Keys on the buttons
- **WHEN** the page has loaded
- **THEN** the shape's button shows "R", the connector's button "A" and the note's button "N"

#### Scenario: Only tools in the toolbar
- **WHEN** the page has loaded
- **THEN** the toolbar holds no colours, widths, fills, file, room or undo buttons

### Requirement: A row of choices for the active tool
While the pen, the shape tool or the connector tool is active, a second row SHALL show below the
toolbar with that tool's choices, picked with one click and the chosen ones pressed. It SHALL
show when the tool is picked, by click, key or the small arrow, and SHALL go away when another
tool is picked. The other tools have no row.

#### Scenario: The row comes and goes
- **WHEN** the user presses R, then V
- **THEN** the shape row shows after R and is gone after V

#### Scenario: The arrow opens the row
- **WHEN** Keep the tool is on, the select tool is active and the user clicks the small arrow beside the connector button
- **THEN** the connector tool is active and its row shows Line, Arrow, the three routes and the words for arrows

### Requirement: Words in the connector tool's row
Only while Keep the tool is on, the connector tool's row SHALL also hold the seven words of "Words for a
new arrow" (`connector-text`) and Own…, which does what Enter does there. They SHALL be grey and do nothing
while no words are offered. Their tooltips SHALL say what the word means and that an arrow starts at whoever
acts, or, while grey, what to do first. In a window too narrow for one line, the row SHALL wrap and stay
inside the board's area.

#### Scenario: Grey until an arrow is drawn
- **WHEN** Keep the tool is on, the user picks the connector tool and clicks "reads", and then draws an arrow between two rectangles
- **THEN** the first click changed nothing, and the words are no longer grey after the arrow

#### Scenario: What a word's tooltip says
- **WHEN** words are offered and the pointer rests on "reads"
- **THEN** the tooltip says "Gets data from what it points at" and "The arrow starts at whoever acts: Service reads Database"

#### Scenario: Own word from the row
- **WHEN** words are offered and the user clicks Own… and types "asks"
- **THEN** the arrow shows "asks", and the connector tool is still active

#### Scenario: A word by keyboard
- **WHEN** words are offered, and the user moves the focus to "writes" with Tab and presses Enter
- **THEN** the arrow shows "writes"

#### Scenario: The words in a narrow window
- **WHEN** the board's area is 480 pixels wide, Keep the tool is on and the connector tool is active
- **THEN** all seven words and Own… are inside the board's area and can be clicked

## REMOVED Requirements

### Requirement: The tool stays active
**Reason**: After one object, most people want to move or change it, and had to press V each time.
**Migration**: "Back to Select after use" is the new default; Keep the tool gives the old behaviour.

## ADDED Requirements

### Requirement: Back to Select after use
While Keep the tool is off, Select SHALL become the active tool, with only the new object selected,
after the shape, connector or frame tool added an object. After the lasso caught something, Select SHALL
become active and what it caught SHALL stay selected. A tool that made or caught nothing SHALL stay
active. The pen and the eraser SHALL always stay active.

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

### Requirement: Back to Select after writing
While Keep the tool is off, Select SHALL become the active tool when the user ends writing with the text
or note tool with Escape or a press on the board, with only the text or note selected that was written.
Moving the focus to a control SHALL NOT change the tool.

#### Scenario: A note, then Select
- **WHEN** the user places a note, types "hello" and presses Escape, or presses on the board beside it
- **THEN** Select is active, the note is selected, and there is no second note

#### Scenario: A colour while writing
- **WHEN** the user writes with the text tool and types a colour into the picker's Hex field
- **THEN** the picker stays open, and the text tool is still active

### Requirement: Keep the tool
The toolbar SHALL begin with a switch, Keep the tool, that shows an open or a closed lock. A click
on it or `Q`, under the same conditions as the keys of the tools, SHALL switch it, without changing the
active tool. While it is on, every tool SHALL stay active after use, with its chosen shape and without
selecting what it made, until the user picks another. It SHALL be off at first, and the browser SHALL keep
the choice for the next visit.

#### Scenario: Several rectangles in a row
- **WHEN** Keep the tool is on, the shape tool with the rectangle is active and the user draws a rectangle
- **THEN** the shape tool is still active, and the next drag draws another rectangle

#### Scenario: The lock keeps the tool
- **WHEN** the frame tool is active, the user clicks the lock and draws a frame
- **THEN** the lock is closed, and the frame tool is still active with nothing selected

#### Scenario: The lock after a reload
- **WHEN** the user presses Q and reloads the page
- **THEN** Keep the tool is still on
