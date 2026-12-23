## MODIFIED Requirements

### Requirement: Colours of the source
Colours, line widths and dashes from `style`, `classDef` and `linkStyle` SHALL be taken over exactly, widths at the scale the diagram is shown at. A box's
line and text SHALL each keep their own colour; a text without one SHALL be black, or white on a dark fill. An arrow
SHALL have the colour of its line for both.

#### Scenario: Colours from classes and styles
- **WHEN** the user converts a flowchart with a class that fills with #ffd8a8, a `style` with the fill lightblue, and a `linkStyle` with a red line 4px wide
- **THEN** the shapes are filled with #ffd8a8 and #add8e6, and the connector is #ff0000 and twice as wide as the outlines

#### Scenario: A box with two colours
- **WHEN** the user converts a flowchart with a `style` with the fill navy, the stroke gold and the colour white
- **THEN** the shape has a gold outline and white text, and no message appears

### Requirement: Say what is different
When the shapes do not show everything as the diagram did, one message SHALL say what: how many boxes took the
nearest shape, how many arrows have one colour for two, that frames lie in frames, and what was left out, such
as links, icons, pictures, diagrams inside boxes and colours of subgraphs. Otherwise there SHALL be no message.

#### Scenario: Told what was left out
- **WHEN** the user converts a flowchart with a `click` link, an icon in a label and a box of the shape "bolt"
- **THEN** one message names the links, the icons and one box with the nearest shape

#### Scenario: Nothing to tell
- **WHEN** the user converts a flowchart of plain boxes and arrows
- **THEN** no message appears
