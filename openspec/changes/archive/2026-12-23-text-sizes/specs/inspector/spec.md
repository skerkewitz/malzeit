# inspector delta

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
- **THEN** the inspector shows the line colours and the text sizes with 24 selected, and no width

### Requirement: Text of shapes and texts in the inspector
With shapes, connectors or texts selected, and while the tool of one is active, the inspector SHALL
show the Markdown switch of `formatted-text` as two buttons, Markdown and Plain. With connectors selected
it SHALL also show the size of their texts. With shapes selected it SHALL also show the text alignment, left and centre, beside the
text size and the text fit. The value the objects share, or that of new objects, SHALL be
pressed, none when they differ. The quick bar SHALL show neither.

#### Scenario: The shape tool shows Markdown
- **WHEN** nothing is selected and the shape tool is active after the page loads
- **THEN** the inspector shows Markdown pressed, and no text alignment

#### Scenario: A plain and a Markdown shape selected
- **WHEN** the user selects a shape with Markdown on and a text with it off
- **THEN** the inspector shows Markdown and Plain with neither pressed, and picking Markdown turns it on for both

#### Scenario: The text of an arrow in the inspector
- **WHEN** the user selects a new arrow
- **THEN** the inspector shows the text size with 16 pressed, and Markdown pressed
