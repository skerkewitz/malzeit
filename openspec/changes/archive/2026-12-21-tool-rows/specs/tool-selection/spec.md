## MODIFIED Requirements

### Requirement: Toolbar with the tools
The toolbar (see "The controls around the board" in `page-layout`) SHALL hold one button each
for select, lasso, pen, shape, connector, text, note and eraser, followed by the Mermaid button
(see `mermaid-diagrams`) and the recognition switch (see `shape-recognition`), and nothing else.
The pen, shape and connector buttons SHALL have a small arrow that picks the tool. Each tool's
button SHALL show its key, look pressed while active, and name its tool and key on hover.

#### Scenario: Toolbar on load
- **WHEN** the page has loaded
- **THEN** the toolbar shows the eight tools, the shape button shows a rectangle, the connector button an arrow, and the pen's button looks pressed

#### Scenario: Pick a tool with the mouse
- **WHEN** the user clicks the shape button
- **THEN** the shape tool is active with its chosen shape, and its button looks pressed

#### Scenario: Keys on the buttons
- **WHEN** the page has loaded
- **THEN** the shape's button shows "R", the connector's button "A" and the note's button "N"

#### Scenario: Only tools in the toolbar
- **WHEN** the page has loaded
- **THEN** the toolbar holds no colours, widths, fills, file, room or undo buttons

## ADDED Requirements

### Requirement: A row of choices for the active tool
While the pen, the shape tool or the connector tool is active, a second row SHALL show below the
toolbar with that tool's choices, picked with one click and the chosen ones pressed. It SHALL
show when the tool is picked, by click, key or the small arrow, and SHALL go away when another
tool is picked. The other tools have no row.

#### Scenario: The row comes and goes
- **WHEN** the user presses R, then V
- **THEN** the shape row shows after R and is gone after V

#### Scenario: The arrow opens the row
- **WHEN** the select tool is active and the user clicks the small arrow beside the connector button
- **THEN** the connector tool is active and its row shows Line, Arrow and the three routes
