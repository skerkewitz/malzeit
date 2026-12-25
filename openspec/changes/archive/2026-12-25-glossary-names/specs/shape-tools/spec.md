# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Routes in the connector's row`
- TO: `### Requirement: Routes in the tool option bar`

## MODIFIED Requirements

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the tool is active, the tool option bar
SHALL show the shapes with a meaning (see `shape-meanings`), the six plain shapes, the
presets Square and Circle, the eight further shapes (see "More shapes") and after them the polygon, with the chosen
one pressed; picking one SHALL keep the tool active with it. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The inspector
SHALL show the same choices.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in the tool option bar
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in the tool option bar
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

### Requirement: Choose Line or Arrow
The connector tool's button SHALL show Line or Arrow, whichever was chosen last. While the
connector tool is active, the tool option bar SHALL show Line, Arrow and the three routes for new
connectors; picking Line or Arrow SHALL make the connector tool active with it. Arrow SHALL be
chosen when the page loads. Choosing Line SHALL set the heads of new connectors to none at both
ends, choosing Arrow to none at the start and an open arrow at the end.

#### Scenario: Pick Line
- **WHEN** the connector tool is active and the user clicks Line in the tool option bar
- **THEN** the connector tool is active, its button shows a line, and the next drag draws a connector without heads

#### Scenario: Back to Arrow
- **WHEN** the connector tool is active with Line and the user picks Arrow
- **THEN** the next drag draws a connector with an open arrow at its end

### Requirement: Routes in the tool option bar
Picking a route in the tool option bar of the connector tool SHALL set the route of new connectors, as the same
pick in the inspector does, and the chosen route SHALL look pressed in both.

#### Scenario: An elbow from the tool option bar
- **WHEN** the connector tool is active and the user clicks Elbow in the tool option bar and draws a connector
- **THEN** the connector is an elbow, and the inspector shows Elbow as the route

### Requirement: What the further shapes usually mean
The tooltip of a further shape SHALL say what it usually stands for in a flowchart, if there is such a use. The
shape SHALL NOT hold this as a meaning (see `shape-meanings`), and a legend SHALL NOT list it.

#### Scenario: The tooltip of the hexagon
- **WHEN** the user points at the hexagon in the tool option bar of the shape tool
- **THEN** the tooltip says that it is often a preparation

### Requirement: Choosing Line or Arrow again
Choosing Line or Arrow SHALL set the heads of new connectors each time, also when it was chosen before or the
connector tool is active with it already. Its key, its place in the tool option bar and the tool's button SHALL all count as
choosing. Heads picked after that SHALL hold until Line or Arrow is chosen again.

#### Scenario: Choosing Arrow again
- **WHEN** the connector tool is active with Arrow, the user picks no head for the end, draws a connector, presses `A` and draws another
- **THEN** the first connector has no head, and the second an open arrow at its end
