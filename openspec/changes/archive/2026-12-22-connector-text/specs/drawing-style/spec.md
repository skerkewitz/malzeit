## MODIFIED Requirements

### Requirement: Style applies to the selection
Picking a style while objects are selected SHALL change the selected objects and become the
style for new objects. A line colour SHALL change every selected object but notes, Mermaid
diagrams and images, which keep their look, and a note colour every selected note. A width SHALL
change the selected strokes, connectors and shapes, a text size the texts and the text of shapes and
connectors, a fill or outline style the shapes.

#### Scenario: Recolour a selection
- **WHEN** a black rectangle and a black stroke are selected and the user picks red
- **THEN** both are red, and the next object drawn is red

#### Scenario: Thicker lines
- **WHEN** a line 1.5 wide and a text of size 24 are selected and the user picks 6
- **THEN** the line is 6 units wide and the text is still size 24

#### Scenario: A diagram in the selection
- **WHEN** a black rectangle and a Mermaid diagram are selected and the user picks red and 6
- **THEN** the rectangle is red and 6 wide, and the diagram looks as before

#### Scenario: Recolour a mixed selection
- **WHEN** a rectangle and an image are selected and the user picks red
- **THEN** the rectangle is red and the image is unchanged

#### Scenario: Fill a selection
- **WHEN** a rectangle, a cylinder and a stroke are selected and the user picks light orange and dotted
- **THEN** the rectangle and the cylinder are filled light orange with dotted outlines, and the stroke is unchanged

#### Scenario: A shape's text takes the colour
- **WHEN** a black rectangle holding "API" is selected and the user picks blue
- **THEN** the outline and the text "API" are blue
