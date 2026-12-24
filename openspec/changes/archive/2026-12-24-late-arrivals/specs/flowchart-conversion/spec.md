## MODIFIED Requirements

### Requirement: Convert a flowchart
Convert to shapes SHALL add the flowchart of a Mermaid diagram to the board as shapes, connectors and frames,
placed and sized as in its drawing, beside the diagram: to its right, or on another side when only there nothing
is in the way. The diagram SHALL stay as it is. The new objects SHALL all be selected, unless the user
went on meanwhile (see "What is ready late" in `clipboard`). They SHALL be in no group and be one step in the history. Nothing SHALL tie them to the diagram afterwards.

#### Scenario: A flowchart becomes shapes
- **WHEN** the user converts a flowchart of two boxes and an arrow
- **THEN** two shapes and a connector stand to the right of the diagram, all three selected, and the connector sticks to both shapes

#### Scenario: Undo a conversion
- **WHEN** the user converts a flowchart and presses Ctrl+Z
- **THEN** only the diagram is on the board
