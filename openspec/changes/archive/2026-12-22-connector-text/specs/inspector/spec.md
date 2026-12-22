## MODIFIED Requirements

### Requirement: Text of shapes and texts in the inspector
With shapes, connectors or texts selected, and while the tool of one is active, the inspector SHALL
show the Markdown switch of `shape-text` as two buttons, Markdown and Plain. With connectors selected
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
- **THEN** the inspector shows the text size with small pressed, and Markdown pressed
