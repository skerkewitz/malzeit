# inspector Delta

## ADDED Requirements

### Requirement: Text of shapes and texts in the inspector
With shapes or texts among the selected objects, and while the shape tool or the text tool is active,
the inspector SHALL show the Markdown switch of `shape-text` and `text-tool` as two buttons, Markdown
and Plain. With shapes selected it SHALL also show the text alignment, left and centre, beside the
text size and the text fit. The value the objects share, or the one for new objects, SHALL be
pressed, and none when they differ. The quick bar SHALL show neither.

#### Scenario: The shape tool shows Markdown
- **WHEN** nothing is selected and the shape tool is active after the page loads
- **THEN** the inspector shows Markdown pressed, and no text alignment

#### Scenario: A plain and a Markdown shape selected
- **WHEN** the user selects a shape with Markdown on and a text with it off
- **THEN** the inspector shows Markdown and Plain with neither pressed, and picking Markdown turns it on for both
