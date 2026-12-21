# selection Delta

## ADDED Requirements

### Requirement: How groups and locked objects show
When several objects or groups are selected, a group SHALL show one frame around it in place of a
frame around each of its objects. A locked selection SHALL show its frame without handles.

#### Scenario: One group selected
- **WHEN** a group of two notes is selected
- **THEN** one frame with four corner handles is shown around both

#### Scenario: A locked note selected
- **WHEN** a locked note is selected
- **THEN** a frame without handles is shown around it

## MODIFIED Requirements

### Requirement: Click to select
With the Select tool, a click on an object SHALL make it the only selected object. An object is
under the pointer as for the eraser: within 6 screen pixels of its drawn line, or inside a filled
shape, text, note, Mermaid diagram or image. Where objects overlap, the one drawn last SHALL be
chosen. A click where there is no object SHALL clear the selection. How groups and locked objects are
picked is in "A group is picked as one" and "Picking locked objects" (`arranging`).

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

### Requirement: Select all and clear
Ctrl+A (Command+A on macOS) SHALL make the Select tool active and select every object on the
board that is not locked. Escape SHALL clear the selection, or go back from inside a group to the
whole group (see `arranging`). Switching to a tool other than Select or Lasso SHALL
clear the selection.

#### Scenario: Select all
- **WHEN** the pen is active and the user presses Ctrl+A
- **THEN** the Select tool is active and every object is selected

#### Scenario: Back to drawing
- **WHEN** objects are selected and the user presses `P`
- **THEN** nothing is selected and the pen is active

### Requirement: Double-click to write
With the Select tool, a double-click on a text or a note SHALL open it for writing, as a click
with the text or note tool does; a double-click on a shape, also inside one without a fill, SHALL
open its text for writing (see `shape-text`); and a double-click on a Mermaid diagram SHALL open
its source editor. An object in a group
SHALL first be picked in it (see "Inside a group" in `arranging`). The tool SHALL stay
Select.

#### Scenario: Edit a note from Select
- **WHEN** the Select tool is active and the user double-clicks a note
- **THEN** the note opens for writing, and after Escape the Select tool is still active

#### Scenario: Edit a diagram from Select
- **WHEN** the Select tool is active and the user double-clicks a Mermaid diagram
- **THEN** the source editor opens with the diagram's source, and the diagram is selected

#### Scenario: Write in an outlined rectangle
- **WHEN** the Select tool is active and the user double-clicks in the middle of a rectangle without a fill
- **THEN** the rectangle opens for writing
