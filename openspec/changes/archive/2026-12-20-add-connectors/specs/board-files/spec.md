## MODIFIED Requirements

### Requirement: Files of older malzeit
Files saved by every older malzeit SHALL open with all their objects. Rectangles and ellipses of
malzeit 0.2.0 and older SHALL become shapes of those kinds without fill or text, the points of
strokes saved before format version 4 SHALL be rounded to a tenth of a canvas unit, and lines and
arrows saved before format version 5 SHALL become straight, solid connectors, a line without
heads and an arrow with an open arrow at its end, stuck to what they were stuck to.

#### Scenario: An old file
- **WHEN** the user opens a file saved by malzeit 0.2.0 with a rectangle, an ellipse and an image
- **THEN** the rectangle and the ellipse are shapes of those kinds without fill or text, and can be given a fill and text

#### Scenario: An old stroke
- **WHEN** the user opens a file saved by malzeit 0.1.0 with a stroke
- **THEN** the stroke is drawn where it was, its points rounded to a tenth of a canvas unit

#### Scenario: Old lines and arrows
- **WHEN** the user opens a file saved by malzeit 0.2.0 with a red line and an arrow stuck to a rectangle and an ellipse
- **THEN** the line is a red connector without heads, the arrow a connector with an open arrow at its end that still sticks to both shapes, and either can be given other heads, a line style and a route
