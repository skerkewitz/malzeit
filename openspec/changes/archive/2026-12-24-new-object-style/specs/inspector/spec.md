## MODIFIED Requirements

### Requirement: Style in the inspector
With objects selected that take a colour, the inspector SHALL show their colours and the width,
the text size for texts, or the note colours for notes, as the quick bar does; for shapes also the
kinds, fills, outline styles, text sizes and text fits, which change only the shapes, and for
rectangles their corners. With nothing selected and a tool active that draws with a style, it
SHALL show that tool's style for new objects, for the shape tool also its kind, fill, outline
style and text size.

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
- **THEN** the inspector shows the kinds, the line colours, the width, the fills, the outline styles and the text sizes with 24 selected for new shapes, and no text fits

#### Scenario: Change the text fit
- **WHEN** a rectangle holding a long sentence is selected and the user picks overflow in the inspector
- **THEN** the text keeps its size and runs out of the rectangle

#### Scenario: The text tool active
- **WHEN** nothing is selected and the text tool is active
- **THEN** the inspector shows the line colours and the text sizes with 24 selected, and no width

### Requirement: Connectors in the inspector
When connectors are among the selected objects, the inspector's style section SHALL also show
the start heads, the end heads, the line styles and the routes, each with the value the
connectors share looking selected (see "Connector style" in `drawing-style`). With nothing
selected and the connector tool active, it SHALL show them for new connectors, with the size of their texts.

#### Scenario: An arrow selected
- **WHEN** the user selects a straight solid arrow
- **THEN** the inspector shows the line colours, the widths, the start heads with none selected, the end heads with the open arrow selected, the line styles with solid selected and the routes with straight selected

#### Scenario: The connector tool active
- **WHEN** nothing is selected and the connector tool is active with Line
- **THEN** the inspector shows the line colours, the widths, the heads, line styles and routes for new connectors, both heads none, and the text sizes with 16 selected
