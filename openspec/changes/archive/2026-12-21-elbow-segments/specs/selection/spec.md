## MODIFIED Requirements

### Requirement: The selection shows
Each selected object SHALL show a thin frame around it, and the selection as a whole a frame
with a handle at each corner. A single selected line or arrow SHALL show a handle at each end
instead of the frame, a handle on each of its control points that looks unlike the ends, and a
smaller handle in the middle of each segment (see "Shape a connector with control points" and
"Shape an elbow by its segments" in `move-and-resize`).

#### Scenario: One rectangle selected
- **WHEN** a rectangle is selected
- **THEN** a frame with four corner handles is shown around it

#### Scenario: One arrow selected
- **WHEN** an arrow without control points is selected on its own
- **THEN** a handle is shown on each of its two ends, and a segment handle halfway between them

#### Scenario: An arrow with a control point selected
- **WHEN** an arrow with one control point is selected on its own
- **THEN** a handle is shown on each end, a handle unlike them on the control point, and a segment handle halfway along each of its two segments

#### Scenario: An elbow selected
- **WHEN** an elbow with three segments is selected on its own
- **THEN** a handle is shown on each end and one in the middle of each of its three segments
