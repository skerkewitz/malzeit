## MODIFIED Requirements

### Requirement: Where a connector's handles sit
The handle of a segment SHALL sit halfway along the part of the segment that is drawn, and SHALL
be left out on a segment shorter than 32 screen pixels, but not on an elbow's inner segments,
which show theirs however short they are. A handle that a text of the connector would cover SHALL show
just below that text and work as at its place, so that the text can be dragged and opened.

#### Scenario: Handles on a short segment
- **WHEN** a straight arrow 200 pixels long has a control point 20 pixels from its end, and the arrow is selected
- **THEN** its long segment shows a segment handle and the 20-pixel segment shows none

#### Scenario: A handle under the text
- **WHEN** a straight arrow with the text "reads" is selected and the user drags the handle below the text 60 pixels down
- **THEN** the arrow runs through a new control point 60 pixels below its middle, and "reads" is still on its line
