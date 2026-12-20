## ADDED Requirements

### Requirement: Connectors in the quick bar
When the selection holds only connectors, the quick bar SHALL also hold the start head, the
route and the end head, each as a button that shows the connectors' common value and opens the
choices in a small menu below the button, which closes after a pick (see "Connector style" in
`drawing-style`). The line style SHALL be only in the inspector.

#### Scenario: Two arrows
- **WHEN** a straight arrow and a curved arrow are selected
- **THEN** the quick bar shows the start head none, the route with none selected, the end head an open arrow, the line colours, the widths, and Delete

#### Scenario: End head from the quick bar
- **WHEN** a line is selected and the user picks the filled triangle from the quick bar's end head
- **THEN** the line ends in a filled triangle

#### Scenario: A connector and a rectangle
- **WHEN** an arrow and a rectangle are selected
- **THEN** the quick bar shows the line colours, the widths and Delete, and no heads or route
