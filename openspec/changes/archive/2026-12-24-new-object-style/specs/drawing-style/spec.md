## ADDED Requirements

### Requirement: What new objects take over
New objects SHALL take over the last pick of each of these: the line colour, the colour of notes, the width, the
fill, the outline style, the kind of shape, a connector's line style and route, its heads until Line or Arrow sets
them (see `shape-tools`), the font, Markdown or Plain (see `formatted-text`) and the text size (see "A text size for
each kind"). A pick SHALL count whether it was made for a tool, for selected objects or in a pinned quick bar.

#### Scenario: Picks for the next shape
- **WHEN** a rectangle is selected, the user picks red, dashed, a light blue fill and Serif for it and draws another rectangle
- **THEN** the other one is red and dashed, filled light blue, with the font Serif

### Requirement: What stays with an object
New objects SHALL NOT take over the corners, the text colour, the text alignment, the text fit, the width of a
text, how long lines of code show, where a stuck end stops and Keep proportions. Copies SHALL have all of these from
what they copy.

#### Scenario: Not for new objects
- **WHEN** a rectangle is selected, the user picks left, Grow, the corner radius 16 and Keep proportions for it and draws another rectangle
- **THEN** the other one has sharp corners, centred text that shrinks, and does not keep its proportions

### Requirement: A text size for each kind
The text size SHALL be remembered separately for texts, for shapes and for connectors: a size picked for one kind
SHALL go to the next object of that kind and leave the others as they are. With several kinds selected, a picked size
SHALL be remembered for each of them. Until one is picked, new texts and shapes SHALL have 24 and new connectors 16.
Recognized shapes, and a shape added at the end of an arrow from a note, SHALL have the size of new ones too.

#### Scenario: A size for the next shape
- **WHEN** a rectangle is selected and the user picks the text size 36, draws another rectangle, and then takes the text tool
- **THEN** the other rectangle has the text size 36, and the inspector shows 24 for new texts

#### Scenario: A size for the next connector
- **WHEN** the connector tool is active and the user picks the text size 24 and draws two arrows
- **THEN** both have the text size 24, and the next text and the next shape have the sizes they had

#### Scenario: A size for several kinds
- **WHEN** a rectangle and an arrow are selected and the user picks the text size 36
- **THEN** the inspector shows 36 for the shape tool and for the connector tool, and 24 for the text tool

#### Scenario: A size for a recognized box
- **WHEN** the text size 36 was picked for the shape tool and the pen draws a rough box that becomes a rectangle
- **THEN** the rectangle has the text size 36

## MODIFIED Requirements

### Requirement: Style applies to the selection
Picking a style while objects are selected SHALL change the selected objects and become the
style for new objects, as far as they take it over (see "What new objects take over"). A line colour SHALL change every selected object but notes, Mermaid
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

### Requirement: Text size
Text SHALL take the selected colour and a size of its own: 16, 24, 36, 64 or 96 canvas units, or any other from 4
to 400 in steps of 0.1 (see "The text size control"), chosen in the inspector, and in the quick bar when only
texts are selected. 24 SHALL be selected for the text tool when the page loads. The width SHALL NOT change texts.

#### Scenario: Large text
- **WHEN** the width is 1.5, the user picks 36 for the text tool and writes a text
- **THEN** the text is 36 canvas units high

#### Scenario: A heading
- **WHEN** the user picks 96 for the text tool and writes two texts
- **THEN** both are 96 canvas units high

#### Scenario: Text size in the quick bar
- **WHEN** one text of size 24 is selected and the user picks 16 in the quick bar's Text size, then types 50 there
- **THEN** the text is size 16, then 50, and the control stays open until Escape
