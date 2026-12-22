## MODIFIED Requirements

### Requirement: Style in the inspector
With objects selected that take a colour, the inspector SHALL show their colours and the width,
the text size for texts, or the note colours for notes, as the quick bar does; for shapes also the
kinds, fills, outline styles, text sizes and text fits, which change only the shapes, and for
rectangles their corners. With nothing selected and a tool active that draws with a style, it
SHALL show that tool's style for new objects, for the shape tool also its kind, fill and outline
style.

#### Scenario: A rectangle selected
- **WHEN** the user selects a red rectangle
- **THEN** the inspector shows the line colours with red selected, the width, the kinds with the rectangle selected, the corners, the fills, the outline styles, the text sizes and the text fits

#### Scenario: The pen active
- **WHEN** nothing is selected and the pen is active
- **THEN** the inspector shows the pen's colour and width for new strokes

#### Scenario: The note tool active
- **WHEN** the note tool is active
- **THEN** the inspector shows the note colours and no width

#### Scenario: The shape tool active
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows the kinds, the line colours, the width, the fills and the outline styles for new shapes, and no text fits

#### Scenario: Change the text fit
- **WHEN** a rectangle holding a long sentence is selected and the user picks overflow in the inspector
- **THEN** the text keeps its size and runs out of the rectangle

#### Scenario: The text tool active
- **WHEN** nothing is selected and the text tool is active
- **THEN** the inspector shows the line colours and the text sizes with medium selected, and no width

## ADDED Requirements

### Requirement: Corners in the inspector
The corners SHALL be one number field for the radius of all corners and a button that opens four
fields, one per corner, top left, top right, bottom right and bottom left. The field SHALL show
"Mixed" when the corners or the selected rectangles differ; a number typed there SHALL set all
four corners. A change SHALL apply to every selected rectangle and leave other objects as they
are (see "Corner radius" in `shape-tools`).

#### Scenario: Radius for two rectangles
- **WHEN** two rectangles and an ellipse are selected and the user types 12 into the corners field
- **THEN** both rectangles have a radius of 12 on all corners, the ellipse is unchanged, and Ctrl+Z makes the corners sharp again

#### Scenario: One corner
- **WHEN** a rectangle with a radius of 12 is selected, the user opens the four fields and types 0 into the top left one
- **THEN** only its top left corner is sharp, and the field for all corners shows "Mixed"
