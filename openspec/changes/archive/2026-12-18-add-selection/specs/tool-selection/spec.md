# Spec Delta

## MODIFIED Requirements

### Requirement: Toolbar with the tools
The page SHALL show a toolbar with one button each for select, lasso, pen, line, rectangle,
ellipse, arrow, text, note and eraser. The button of the active tool SHALL look pressed, and
each button SHALL name its tool and key when the pointer rests on it.

#### Scenario: Toolbar on load
- **WHEN** the page has loaded
- **THEN** the toolbar shows the ten tools, and the pen's button looks pressed

#### Scenario: Pick a tool with the mouse
- **WHEN** the user clicks the rectangle button
- **THEN** the rectangle tool is active and its button looks pressed

### Requirement: A key for each tool
Pressing `V`, `S`, `P`, `L`, `R`, `O`, `A`, `T`, `N` or `E` SHALL make select, lasso, pen,
line, rectangle, ellipse, arrow, text, note or eraser the active tool. The keys SHALL do
nothing while the user is typing text, while Ctrl, Alt or Meta is held, or while a drag is in
progress.

#### Scenario: Switch with a key
- **WHEN** the pen is active and the user presses `R`
- **THEN** the rectangle tool is active

#### Scenario: Note tool by key
- **WHEN** the pen is active and the user presses `N`
- **THEN** the note tool is active

#### Scenario: Select and lasso by key
- **WHEN** the pen is active and the user presses `V`, then `S`
- **THEN** the Select tool is active, then the Lasso tool

#### Scenario: Typing a letter in a text
- **WHEN** the user is writing a text on the board and types `r`
- **THEN** the letter goes into the text and the tool stays the text tool
