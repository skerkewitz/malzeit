## MODIFIED Requirements

### Requirement: Toolbar with the tools
The page SHALL show a toolbar at the top centre with one button each for select, lasso, pen,
line, rectangle, ellipse, arrow, text, note and eraser, followed by the Mermaid button (see
`mermaid-diagrams`) and the recognition switch (see `shape-recognition`), and nothing else. Each
tool's button SHALL show its key in small letters. The button of the active tool SHALL look
pressed, and each button SHALL name its tool and key when the pointer rests on it.

#### Scenario: Toolbar on load
- **WHEN** the page has loaded
- **THEN** the toolbar shows the ten tools, and the pen's button looks pressed

#### Scenario: Pick a tool with the mouse
- **WHEN** the user clicks the rectangle button
- **THEN** the rectangle tool is active and its button looks pressed

#### Scenario: Keys on the buttons
- **WHEN** the page has loaded
- **THEN** the rectangle's button shows "R" and the note's button shows "N"

#### Scenario: Only tools in the toolbar
- **WHEN** the page has loaded
- **THEN** the toolbar holds no colours, widths, file, room or undo buttons
