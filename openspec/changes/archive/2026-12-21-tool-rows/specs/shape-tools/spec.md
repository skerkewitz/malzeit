## MODIFIED Requirements

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the shape tool is active, its row
below the toolbar (see "A row of choices for the active tool" in `tool-selection`) SHALL show the
six shapes with the chosen one pressed; picking one SHALL keep the shape tool active with that
shape. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The
inspector SHALL show the six shapes as well.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in its row
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in its row
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

### Requirement: Choose Line or Arrow
The connector tool's button SHALL show Line or Arrow, whichever was chosen last. While the
connector tool is active, its row SHALL show Line, Arrow and the three routes for new
connectors; picking Line or Arrow SHALL make the connector tool active with it. Arrow SHALL be
chosen when the page loads. Choosing Line SHALL set the heads of new connectors to none at both
ends, choosing Arrow to none at the start and an open arrow at the end.

#### Scenario: Pick Line
- **WHEN** the connector tool is active and the user clicks Line in its row
- **THEN** the connector tool is active, its button shows a line, and the next drag draws a connector without heads

#### Scenario: Back to Arrow
- **WHEN** the connector tool is active with Line and the user picks Arrow
- **THEN** the next drag draws a connector with an open arrow at its end

## ADDED Requirements

### Requirement: Routes in the connector's row
Picking a route in the connector tool's row SHALL set the route of new connectors, as the same
pick in the inspector does, and the chosen route SHALL look pressed in both.

#### Scenario: An elbow from the row
- **WHEN** the connector tool is active and the user clicks Elbow in its row and draws a connector
- **THEN** the connector is an elbow, and the inspector shows Elbow as the route
