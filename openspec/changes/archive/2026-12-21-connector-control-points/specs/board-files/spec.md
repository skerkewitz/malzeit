## ADDED Requirements

### Requirement: Curves of older malzeit
A curved connector saved before format version 6 SHALL open as a curve through one control
point, the middle of its old bend.

#### Scenario: An old curve
- **WHEN** the user opens a file saved by malzeit 0.3.0 with a curved connector bent 50 pixels to one side
- **THEN** the connector is drawn as a curve through the point 50 pixels off the middle of its ends, and selecting it shows a control point there that can be dragged
