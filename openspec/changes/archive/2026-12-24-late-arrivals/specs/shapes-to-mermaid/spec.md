## MODIFIED Requirements

### Requirement: Convert to Mermaid
Convert to Mermaid (see `quick-bar`) SHALL add a Mermaid flowchart made from the objects and what the frames
among them hold, and leave those as they are. It SHALL stand to their right, or below, left or above where that
is free, be the only selected object and be in view, unless the user went on meanwhile (see "What is
ready late" in `clipboard`). Adding it SHALL be one change. When Mermaid cannot draw it,
or its source is too long, nothing SHALL be added and a notice SHALL say so.

#### Scenario: A flowchart drawn on the board
- **WHEN** a box "Check order", an arrow to a diamond "In stock?" on its right and the diamond are selected, and the user chooses Convert to Mermaid
- **THEN** a flowchart from left to right with both boxes and the arrow stands to the right of the shapes, it is selected, and the shapes are unchanged

#### Scenario: Undo the conversion
- **WHEN** the user converts shapes and presses Ctrl+Z
- **THEN** the diagram is gone and the shapes are as they were

#### Scenario: No room on the right
- **WHEN** another object lies right of the shapes and the user converts them
- **THEN** the diagram stands below them
