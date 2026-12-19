# Spec Delta

## MODIFIED Requirements

### Requirement: Resize with the corner handles
Dragging a corner handle of the selection SHALL scale the selected objects from the opposite
corner, following the pointer. Shift SHALL keep the selection's proportions. A selection that
contains a text, a Mermaid diagram or an image SHALL always keep its proportions; a text's size
SHALL scale with it, and a diagram's drawing and an image's picture SHALL scale with their box.
Line widths SHALL stay as they are. The selection SHALL NOT turn over: it stops at a small
minimum size.

#### Scenario: Larger rectangle
- **WHEN** a 100 by 100 rectangle is selected and the user drags its bottom right handle 50 pixels right and 100 pixels down
- **THEN** the rectangle is 150 wide and 200 high, with its top left corner where it was

#### Scenario: Note text refits
- **WHEN** a note is made twice as large
- **THEN** its text is laid out again for the new size and still fits inside it

#### Scenario: Text keeps its proportions
- **WHEN** a text of size 24 is selected and the user drags a corner so that the selection becomes twice as wide
- **THEN** the text is size 48, and the selection is twice as wide and twice as high

#### Scenario: Diagram keeps its proportions
- **WHEN** a Mermaid diagram 300 wide and 100 high is selected and the user drags its bottom right handle until the selection is 600 wide
- **THEN** the diagram is 600 wide and 200 high, and its drawing is twice as large

#### Scenario: Image keeps its proportions
- **WHEN** an image 400 wide and 300 high is selected and the user drags its bottom right handle until the selection is 200 wide
- **THEN** the image is 200 wide and 150 high, and shows the whole picture
