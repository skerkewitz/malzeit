## MODIFIED Requirements

### Requirement: Draw a shape by dragging
With the connector or shape tool, dragging with the left mouse button SHALL draw that shape
from where the drag starts to where it ends. Connectors SHALL run from the start point to the
end point, with the heads, line style and route of the connector style (see `connectors`); the
shape tool's shapes SHALL fill the box spanned by the two points.

#### Scenario: Rectangle
- **WHEN** the shape tool with the rectangle is active and the user drags from one point to another
- **THEN** a rectangle with those two points as opposite corners is on the board

#### Scenario: Ellipse
- **WHEN** the shape tool with the ellipse is active and the user drags from one point to another
- **THEN** an ellipse that touches all four sides of the box spanned by the two points is on the board

#### Scenario: Line
- **WHEN** the connector tool with Line is active and the user drags from one point to another
- **THEN** a straight line from the first point to the second is on the board

### Requirement: Arrow head
An arrow SHALL be a connector with an open head at its end point, made of two short lines whose
length grows with the arrow's width.

#### Scenario: Arrow
- **WHEN** the connector tool with Arrow is active and the user drags from left to right
- **THEN** a line is drawn with a head at the right end that points to the right

## ADDED Requirements

### Requirement: Choose Line or Arrow
The connector tool's button SHALL show Line or Arrow, whichever was chosen last, and have a
small arrow that opens the two; picking one SHALL make the connector tool active with it. Arrow
SHALL be chosen when the page loads. Choosing Line SHALL set the heads of new connectors to
none at both ends, choosing Arrow to none at the start and an open arrow at the end; the
inspector and the quick bar change them from there.

#### Scenario: Pick Line
- **WHEN** the user opens the connector chooser on the toolbar and picks Line
- **THEN** the connector tool is active, its button shows a line, and the next drag draws a connector without heads

#### Scenario: Back to Arrow
- **WHEN** the connector tool is active with Line and the user picks Arrow
- **THEN** the next drag draws a connector with an open arrow at its end
