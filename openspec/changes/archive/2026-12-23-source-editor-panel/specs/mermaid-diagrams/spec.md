## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Source editor panel
The source editor SHALL open from the inspector's button, by double-clicking a diagram that is no
mind map, and on inserting one. It SHALL hold the source with the cursor in it, show the error line,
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
Text typed into the source editor or the inspector's source box SHALL reach the board whatever comes
next, also when it comes before the pause after the last key is over. A copy of the diagram SHALL have
the source as typed.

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

## REMOVED Requirements

### Requirement: Source editor
**Reason**: The editor no longer blocks the page. Its scenario "The page waits" said that a tool
cannot be picked while the editor is open; now picking one closes the editor.
**Migration**: "Source editor panel" keeps the other scenarios; "The page while the source editor
is open" says what the page does meanwhile.
