## MODIFIED Requirements

### Requirement: Style in the inspector
With objects selected that take a colour or width, the inspector SHALL show their colours and
widths, or the note colours for notes, as the quick bar does (see `quick-bar`); when shapes are
among them, also the shape kinds, fills, outline styles, text sizes and text fits, which change
only the shapes. With nothing selected and a tool active that draws with a style, it SHALL show
that tool's style for new objects, for the shape tool also its kind, fill and outline style.

#### Scenario: A rectangle selected
- **WHEN** the user selects a red rectangle
- **THEN** the inspector shows the line colours with red selected, the widths, the kinds with the rectangle selected, the fills, the outline styles, the text sizes and the text fits

#### Scenario: The pen active
- **WHEN** nothing is selected and the pen is active
- **THEN** the inspector shows the pen's colour and width for new strokes

#### Scenario: The note tool active
- **WHEN** the note tool is active
- **THEN** the inspector shows the note colours and no widths

#### Scenario: The shape tool active
- **WHEN** nothing is selected and the shape tool is active
- **THEN** the inspector shows the kinds, the line colours, the widths, the fills and the outline styles for new shapes, and no text fits

#### Scenario: Change the text fit
- **WHEN** a rectangle holding a long sentence is selected and the user picks overflow in the inspector
- **THEN** the text keeps its size and runs out of the rectangle
