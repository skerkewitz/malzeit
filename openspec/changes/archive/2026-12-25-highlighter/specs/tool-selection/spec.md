## MODIFIED Requirements

### Requirement: Toolbar with the tools
The toolbar (`page-layout`) SHALL hold the switch of "Tool
selection lock", one button each for select, lasso, pen, highlighter, shape, connector, text, note, frame and eraser, the Mermaid
button (`mermaid-diagrams`) and the recognition switch (`shape-recognition`), and nothing else.
The pen, highlighter, shape and connector buttons SHALL have a small arrow that picks the tool. Each tool's button
SHALL show its key, look pressed while active, and name both on hover.

#### Scenario: Toolbar on load
- **WHEN** the page has loaded
- **THEN** the toolbar shows the ten tools, the shape button shows a rectangle, the connector button an arrow, and the pen's button looks pressed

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
Pressing `V`, `S`, `P`, `H`, `L`, `R`, `A`, `T`, `N`, `F` or `E` SHALL make select, lasso, pen, highlighter, the
connector with Line, shape, the connector with Arrow, text, note, frame or eraser the active tool; `R`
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

### Requirement: Back to Select after use
While the tool selection lock is off, Select SHALL become the active tool, with only the new object selected,
after the shape, connector or frame tool added an object. After the lasso caught something, Select SHALL
become active and what it caught SHALL stay selected. A tool that made or caught nothing SHALL stay
active. The pen, the highlighter and the eraser SHALL always stay active.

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
