## MODIFIED Requirements

### Requirement: Click to select
With the Select tool, a click on an object SHALL make it the only selected object. An object is
under the pointer as for the eraser: within 6 screen pixels of its drawn line, or inside a filled
shape, text, note, Mermaid diagram or image. Where objects overlap, the one drawn last SHALL be
chosen. A click where there is no object SHALL clear the selection.

#### Scenario: Select a rectangle
- **WHEN** the Select tool is active and the user clicks on the outline of a rectangle
- **THEN** the rectangle is selected

#### Scenario: Click on empty space
- **WHEN** objects are selected and the user clicks where there is no object
- **THEN** nothing is selected

#### Scenario: Select a diagram
- **WHEN** the Select tool is active and the user clicks inside a Mermaid diagram, away from its lines
- **THEN** the diagram is selected

#### Scenario: Select an image
- **WHEN** the Select tool is active and the user clicks in the middle of an image
- **THEN** the image is selected

#### Scenario: Select a filled shape
- **WHEN** the Select tool is active and the user clicks in the middle of a cloud with a light grey fill
- **THEN** the cloud is selected

#### Scenario: Inside an outlined shape
- **WHEN** the Select tool is active and the user clicks in the middle of a large rectangle without a fill, with nothing under it
- **THEN** nothing is selected

### Requirement: Double-click to write
With the Select tool, a double-click on a text or a note SHALL open it for writing, as a click
with the text or note tool does; a double-click on a shape, also inside one without a fill, SHALL
open its text for writing (see `shape-text`); and a double-click on a Mermaid diagram SHALL open
its source editor. The tool SHALL stay Select.

#### Scenario: Edit a note from Select
- **WHEN** the Select tool is active and the user double-clicks a note
- **THEN** the note opens for writing, and after Escape the Select tool is still active

#### Scenario: Edit a diagram from Select
- **WHEN** the Select tool is active and the user double-clicks a Mermaid diagram
- **THEN** the source editor opens with the diagram's source, and the diagram is selected

#### Scenario: Write in an outlined rectangle
- **WHEN** the Select tool is active and the user double-clicks in the middle of a rectangle without a fill
- **THEN** the rectangle opens for writing
