# Spec Delta

## MODIFIED Requirements

### Requirement: Line widths
The inspector, the quick bar and the pen's row SHALL offer the width where they show line colours for more than texts:
ten stops, 1, 1.5, 2, 3, 4, 6, 8, 12, 16 and 24 canvas units, and any width from 0.5 to 50 in steps
of 0.1 (see "The width control"). 3 SHALL be the width when the page loads. Texts, notes, diagrams
and images have no width.

#### Scenario: Pick a width
- **WHEN** the line tool is active, the user picks 6 in the inspector and draws a line
- **THEN** the line is 6 canvas units wide

#### Scenario: A width from the pen's row
- **WHEN** the pen is active, the user types 1.5 into the width of its row and draws a stroke
- **THEN** the stroke is 1.5 canvas units wide, and the inspector shows 1.5

### Requirement: Outline styles
The inspector SHALL offer, where it shows a shape's style, three outline
styles: solid, dashed and dotted. Dashes and dots SHALL scale with the shape's width. The
selected style SHALL look selected. Solid SHALL be selected when the page loads. Strokes SHALL
stay solid; connectors have line styles of their own (see "Connector line styles" in
`connectors`).

#### Scenario: Dashed ellipse
- **WHEN** the shape tool with the ellipse is active, the user picks dashed and draws an ellipse
- **THEN** the ellipse's outline is dashed

### Requirement: Connector style
A connector's start head, end head, line style and route SHALL be its connector style. Picking
one in the inspector, or a head or the route in the quick bar, SHALL change the selected connectors
and no other object, and SHALL become the style of new connectors, the heads until Line or Arrow is chosen (see `shape-tools`). With nothing
selected and the connector tool active, a pick SHALL change only the style of new connectors.
A new connector SHALL be solid and straight when the page loads.

#### Scenario: Heads for the selection
- **WHEN** an arrow and a rectangle are selected and the user picks the filled circle as start head
- **THEN** the arrow has a filled circle at its start, the rectangle is unchanged, and after `A` the next connector drawn has no head at its start again

#### Scenario: Style for new connectors
- **WHEN** nothing is selected, the connector tool is active, and the user picks elbow and dashed in the inspector and draws a connector
- **THEN** the new connector is a dashed elbow

### Requirement: Text size
Text SHALL take the selected colour and a size of its own: 16, 24, 36, 64 or 96 canvas units, or any other from 4
to 400 in steps of 0.1 (see "The text size control"), chosen in the inspector, and for texts in the quick
bar (see "Style in the quick bar" in `quick-bar`). 24 SHALL be selected for the text tool when the page loads. The width SHALL NOT change texts.

#### Scenario: Large text
- **WHEN** the width is 1.5, the user picks 36 for the text tool and writes a text
- **THEN** the text is 36 canvas units high

#### Scenario: A heading
- **WHEN** the user picks 96 for the text tool and writes two texts
- **THEN** both are 96 canvas units high

#### Scenario: Text size in the quick bar
- **WHEN** one text of size 24 is selected and the user picks 16 in the quick bar's Text size, then types 50 there
- **THEN** the text is size 16, then 50, and the control stays open until Escape

### Requirement: What new objects take over
New objects SHALL, but for "What goes by another object", take over the last pick of each of these: the line colour, the colour of notes, the width, the
fill, the outline style, the kind of shape, a connector's line style and route, its heads until Line or Arrow sets
them (see `shape-tools`), the font, Markdown or Plain (see `formatted-text`) and the text size (see "A text size for
each kind"). A pick for a tool, for selected objects or in a pinned quick bar SHALL count.

#### Scenario: Picks for the next shape
- **WHEN** a rectangle is selected, the user picks red, dashed, a light blue fill and Serif for it and draws another rectangle
- **THEN** the other one is red and dashed, filled light blue, with the font Serif

## ADDED Requirements

### Requirement: What goes by another object
A connector drawn from a dot and what is added at its end SHALL look as `connect-from-dots` says, and recognized shapes as
`shape-recognition` says, whatever was picked last.

#### Scenario: An arrow from a dot after a pick
- **WHEN** the last arrow drawn is black, and the user picks red for a rectangle and drags an arrow from its right dot
- **THEN** the new arrow is black, and an arrow drawn with the connector tool afterwards is red
