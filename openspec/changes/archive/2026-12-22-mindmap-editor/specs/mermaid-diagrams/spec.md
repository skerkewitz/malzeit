# Spec Delta

## MODIFIED Requirements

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

### Requirement: The look of diagrams
Diagrams SHALL be drawn with malzeit's black for lines and text, white fills, and the board's
font, so that they sit with the drawn shapes and notes on the board. Parts that a diagram tells
apart by colour, such as slices of a pie chart or series of a chart, SHALL be in greys; for mind
maps see "The look of mind maps". Sankey, architecture and C4 diagrams MAY keep Mermaid's own
colours.

#### Scenario: A flowchart box
- **WHEN** the board shows a flowchart with the box "Start"
- **THEN** the box has a dark outline, a white inside and dark text in the board's font

### Requirement: Source editor
The source editor SHALL open from the inspector's button, by double-clicking a diagram that is no
mind map, and on inserting one. It SHALL float above the page with the rest of the page dimmed;
nothing else on the page SHALL react until it is closed. It SHALL hold the source with the cursor in
it, show the error line, be movable by its title bar and resizable, and close with its Close button
or Escape. Only one editor SHALL be open at a time.

#### Scenario: Write in the editor
- **WHEN** the user double-clicks a diagram, types in the editor and presses Escape
- **THEN** the editor closes, the diagram shows the new source, and it is still selected

#### Scenario: The page waits
- **WHEN** the source editor is open and the user clicks the pen button in the toolbar
- **THEN** the tool does not change and the editor stays open

#### Scenario: Resize the editor
- **WHEN** the user drags the editor's bottom right corner 200 pixels to the right
- **THEN** the editor and its text area are 200 pixels wider

## ADDED Requirements

### Requirement: Insert a diagram of another type
A type picked in the row of diagram types (see `tool-selection`) SHALL add a diagram with a short
example of that type as its source, placed and selected as with `M`. The source editor SHALL open,
for a mind map the mind map editor (see `mindmap-editor`). A new mind map SHALL have only the root
"Topic" and be coloured by depth.

#### Scenario: Insert a sequence diagram
- **WHEN** the user clicks the Mermaid button and then Sequence in its row
- **THEN** a sequence diagram appears in the middle of the board, it is selected, and the source editor is open

#### Scenario: Insert a mind map
- **WHEN** the user clicks the Mermaid button and then Mind map in its row
- **THEN** a mind map with only the root "Topic" appears in the middle of the board, coloured by depth, and the mind map editor is open with the root selected

### Requirement: The look of mind maps
A mind map SHALL be drawn in greys, unless its source asks for colours by depth or by main branch:
then it SHALL have malzeit's light colours with dark text, or the colours its source sets. The
corners of a rounded box SHALL be clearly round, those of a box square.

#### Scenario: A mind map without colours
- **WHEN** the board shows a mind map whose source does not say what to colour by
- **THEN** its nodes are grey

#### Scenario: A mind map with its own colours
- **WHEN** the user pastes a mind map whose settings colour by depth and set the root's colour to `#374151` with white text
- **THEN** the root is drawn in `#374151` with white text, and the levels without a colour in the settings have malzeit's

#### Scenario: Box and rounded box
- **WHEN** a mind map has a box and a rounded box
- **THEN** the box has square corners and the rounded box clearly round ones
