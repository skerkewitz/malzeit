## ADDED Requirements

### Requirement: Connectors in the inspector
When connectors are among the selected objects, the inspector's style section SHALL also show
the start heads, the end heads, the line styles and the routes, each with the value the
connectors share looking selected (see "Connector style" in `drawing-style`). With nothing
selected and the connector tool active, it SHALL show them for new connectors.

#### Scenario: An arrow selected
- **WHEN** the user selects a straight solid arrow
- **THEN** the inspector shows the line colours, the widths, the start heads with none selected, the end heads with the open arrow selected, the line styles with solid selected and the routes with straight selected

#### Scenario: The connector tool active
- **WHEN** nothing is selected and the connector tool is active with Line
- **THEN** the inspector shows the line colours, the widths, and the heads, line styles and routes for new connectors, both heads none
