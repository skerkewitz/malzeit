# mermaid-diagrams Delta

## ADDED Requirements

### Requirement: Change the look of diagrams
Choosing a look SHALL draw every selected diagram in it as one change, and leave the sources as they are. As with a
new source (see "Size follows the source"), a diagram SHALL keep its top left corner and its scale and take the size
Mermaid draws it at in the new look. A diagram whose source has an error SHALL keep its size. Locked diagrams SHALL
stay as they are. An open source editor SHALL stay open, and what is typed in it SHALL reach the board.

#### Scenario: Another look
- **WHEN** a diagram was resized to twice its drawn size and the user gives it the look Mermaid
- **THEN** it shows Mermaid's colours at twice the size Mermaid draws it at, with its top left corner where it was, and the same source

#### Scenario: The look of several diagrams
- **WHEN** a diagram in Board, one in Plain and a rectangle are selected, the user chooses Mermaid and then presses Ctrl+Z
- **THEN** both diagrams have the look Mermaid after the choice and their own looks again after the undo, and the rectangle never changes

#### Scenario: Another look while editing
- **WHEN** the user types in the source editor, at once chooses another look and types on
- **THEN** the editor stays open, the diagram has the new look and all that was typed, and each undo takes back one of the three steps

### Requirement: Colours of the source win over the look
A colour that the source of a diagram sets itself, in a style line, a class or its settings, SHALL be drawn as it is
written in every look. A look SHALL set only what the source leaves open.

#### Scenario: A style line wins
- **WHEN** a flowchart has the line `style A fill:#ff0000` and the user gives it each look in turn
- **THEN** the box A is filled with #ff0000 in all of them

#### Scenario: A colour of a Sankey node
- **WHEN** a Sankey diagram sets the colour of one node in its settings and has the look Board
- **THEN** that node has its own colour, and the others have the look's

### Requirement: The look of new and of older diagrams
A new diagram SHALL have the look Board, whether it is inserted, pasted as text, made from shapes or added by a
coding agent. A diagram saved without a look SHALL be Plain, as it was before looks existed.

#### Scenario: A diagram without a look
- **WHEN** the user opens a file of malzeit 0.11.0 with a flowchart
- **THEN** its boxes have a dark outline and a white inside, and it is saved again without a look

## MODIFIED Requirements

### Requirement: The look of diagrams
A diagram SHALL have one of three looks as a whole, for every diagram type: Board, malzeit's line colours with
light fills and dark text; Mermaid, the colours Mermaid's own website shows; and Plain, black lines and text on
white, with greys for parts told apart by colour, such as slices of a pie chart. Each SHALL use the board's font.
In Plain, Sankey, architecture and C4 diagrams MAY keep Mermaid's own colours.

#### Scenario: A flowchart box
- **WHEN** the user inserts a flowchart with the box "Start"
- **THEN** the box has a blue outline, a light blue inside and dark text in the board's font

#### Scenario: A diagram exported in its look
- **WHEN** the user exports a board with a flowchart in the look Board as SVG and as PNG
- **THEN** both show the boxes with their light blue inside

#### Scenario: Text that can be read
- **WHEN** a flowchart, a pie chart, a Gantt chart, a Git graph and a C4 diagram are drawn in the looks Board and Mermaid
- **THEN** every text has a contrast of at least 4.5 to 1 with what is behind it

### Requirement: The look of mind maps
A mind map SHALL be coloured by depth or by main branch, as its source asks; without that it SHALL be grey in Plain
and coloured by main branch in the other looks. It SHALL have malzeit's light colours with dark text, or the colours
its source sets. In Mermaid the colours SHALL be Mermaid's, as an outline with a light tint inside. The corners of a
rounded box SHALL be clearly round, those of a box square.

#### Scenario: A mind map without colours
- **WHEN** the board shows a mind map in Plain whose source does not say what to colour by
- **THEN** its nodes are grey

#### Scenario: A mind map in Board without colours
- **WHEN** the board shows a mind map in Board whose source does not say what to colour by
- **THEN** each main branch has one of malzeit's light colours

#### Scenario: A mind map with its own colours
- **WHEN** the user pastes a mind map whose settings colour by depth and set the root's colour to `#374151` with white text
- **THEN** the root is drawn in `#374151` with white text, and the levels without a colour in the settings have malzeit's

#### Scenario: Box and rounded box
- **WHEN** a mind map has a box and a rounded box
- **THEN** the box has square corners and the rounded box clearly round ones
