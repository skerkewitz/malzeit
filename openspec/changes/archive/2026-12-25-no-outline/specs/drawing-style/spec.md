## MODIFIED Requirements

### Requirement: Outline styles
The inspector SHALL offer, where it shows a shape's style, these outline
styles: solid, dashed, dotted and none (see "When None is offered"). Dashes and dots SHALL scale with the shape's width. The
selected style SHALL look selected. Solid SHALL be selected when the page loads. Strokes SHALL
stay solid; connectors have line styles of their own (see "Connector line styles" in
`connectors`).

#### Scenario: Dashed ellipse
- **WHEN** the shape tool with the ellipse is active, the user picks dashed and draws an ellipse
- **THEN** the ellipse's outline is dashed

## ADDED Requirements

### Requirement: No outline
A shape of any kind SHALL be able to have no outline. It then SHALL show its fill and its text alone, without the lines
inside its form, such as the front of a cylinder's top. It SHALL keep the colour and the width for when an outline comes
back, and a text in the outline's colour SHALL keep that colour.

#### Scenario: A coloured area without an outline
- **WHEN** a light blue rectangle with a red outline and the text "Rack" is selected and the user picks None
- **THEN** no line is drawn around it, the fill is as before and "Rack" is still red

#### Scenario: The outline comes back
- **WHEN** a filled shape with a red outline 6 wide gets None and then Solid
- **THEN** its outline is red and 6 wide again

### Requirement: When None is offered
None SHALL be offered while one of the selected shapes has a fill or a text, and for new shapes while a fill is chosen.
Picking it SHALL leave shapes with neither as they are.

#### Scenario: Nothing else to be seen
- **WHEN** a rectangle without fill and text is selected
- **THEN** None is not offered

#### Scenario: Several shapes with None
- **WHEN** a filled rectangle and an empty one are selected and the user picks None
- **THEN** the filled one has no outline, and the empty one keeps its own

### Requirement: No shape vanishes
A shape that has None but neither fill nor text SHALL look and behave as with a solid outline, until it gets one of them.

#### Scenario: The fill goes
- **WHEN** a filled rectangle without an outline and without a text is selected and the user picks No fill
- **THEN** it has a solid outline in its colour and width, and with a new fill it has none again

#### Scenario: Two people take away one half each
- **WHEN** Stefan picks None for a filled rectangle while Anna takes its fill away
- **THEN** both see the rectangle with a solid outline

### Requirement: No outline for new shapes
None SHALL be taken over by new shapes that start with a fill. One that starts without a fill SHALL have a solid outline,
also once a text is written into it.

#### Scenario: The next bar of a meter
- **WHEN** the user draws a shape with a light green fill, picks None for it and draws another one
- **THEN** the other one is light green without an outline

#### Scenario: A new shape without a fill
- **WHEN** None was picked last, and the user picks No fill for the shape tool, draws a rectangle and writes into it
- **THEN** the rectangle has a solid outline before and after
