# tool-selection Specification

## Purpose

Which drawing tool is active and how the user switches between them: with the toolbar or a
single key, so that switching costs no more than reaching for another pen.

## Requirements

### Requirement: Toolbar with the tools
The toolbar (see "The controls around the board" in `page-layout`) SHALL hold one button each
for select, lasso, pen, shape, connector, text, note and eraser, followed by the Mermaid button
(see `mermaid-diagrams`) and the recognition switch (see `shape-recognition`), and nothing else.
Each tool's button SHALL show its key in small letters. The button of the active tool SHALL look
pressed, and each button SHALL name its tool and key when the pointer rests on it.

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

### Requirement: A key for each tool
Pressing `V`, `S`, `P`, `L`, `R`, `A`, `T`, `N` or `E` SHALL make select, lasso, pen, the
connector with Line, shape, the connector with Arrow, text, note or eraser the active tool; `R`
keeps the chosen shape. `O` SHALL make the shape tool active with the ellipse as its chosen
shape. The keys SHALL do nothing while the user writes in a text field (see "Keys go into a
focused text field" in `page-layout`), while Ctrl, Alt or Meta is held, or while a drag is in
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

### Requirement: The tool stays active
After an object was drawn, written or erased, the tool that made it SHALL stay active, with its
chosen shape, until the user picks another.

#### Scenario: Several rectangles in a row
- **WHEN** the shape tool with the rectangle is active and the user draws a rectangle
- **THEN** the shape tool is still active, and the next drag draws another rectangle
