## MODIFIED Requirements

### Requirement: Connector style
A connector's start head, end head, line style and route SHALL be its connector style. Picking
one in the inspector or the quick bar SHALL change the selected connectors and leave the other
selected objects as they are, and SHALL become the style of new connectors,
heads until Line or Arrow is chosen (see `shape-tools`). With nothing
selected and the connector tool active, a pick SHALL change only the style of new connectors.
A new connector SHALL be solid and straight when the page loads.

#### Scenario: Heads for the selection
- **WHEN** an arrow and a rectangle are selected and the user picks the filled circle as start head
- **THEN** the arrow has a filled circle at its start, the rectangle is unchanged, and after `A` the next connector drawn has no head at its start again

#### Scenario: Style for new connectors
- **WHEN** nothing is selected, the connector tool is active, and the user picks elbow and dashed in the inspector and draws a connector
- **THEN** the new connector is a dashed elbow
