# Spec Delta

## MODIFIED Requirements

### Requirement: Click to select
With the Select tool, a click on an object SHALL make it the only selected object. An object is
under the pointer as for the eraser: within 6 screen pixels of its drawn line, or inside a
text, note, Mermaid diagram or image. Where objects overlap, the one drawn last SHALL be chosen.
A click where there is no object SHALL clear the selection.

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
