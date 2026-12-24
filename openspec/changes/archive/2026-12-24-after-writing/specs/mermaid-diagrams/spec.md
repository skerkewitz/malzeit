## MODIFIED Requirements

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
