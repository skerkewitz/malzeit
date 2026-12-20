## MODIFIED Requirements

### Requirement: Outline styles
The inspector and the quick bar SHALL offer, where they show a shape's style, three outline
styles: solid, dashed and dotted. Dashes and dots SHALL scale with the shape's width. The
selected style SHALL look selected. Solid SHALL be selected when the page loads. Strokes SHALL
stay solid; connectors have line styles of their own (see "Connector line styles" in
`connectors`).

#### Scenario: Dashed ellipse
- **WHEN** the shape tool with the ellipse is active, the user picks dashed and draws an ellipse
- **THEN** the ellipse's outline is dashed

## ADDED Requirements

### Requirement: Connector style
A connector's start head, end head, line style and route SHALL be its connector style. Picking
one in the inspector or the quick bar SHALL change the selected connectors and leave the other
selected objects as they are, and SHALL become the style of new connectors. With nothing
selected and the connector tool active, a pick SHALL change only the style of new connectors.
A new connector SHALL be solid and straight when the page loads.

#### Scenario: Heads for the selection
- **WHEN** an arrow and a rectangle are selected and the user picks the filled circle as start head
- **THEN** the arrow has a filled circle at its start, the rectangle is unchanged, and the next connector drawn has one too

#### Scenario: Style for new connectors
- **WHEN** nothing is selected, the connector tool is active, and the user picks elbow and dashed in the inspector and draws a connector
- **THEN** the new connector is a dashed elbow
