## MODIFIED Requirements

### Requirement: Subgraphs become frames
A subgraph SHALL become a frame with its title as the name, and hold the shapes in it. A subgraph inside another
one SHALL become a frame in the frame of the outer one.

#### Scenario: A subgraph in a subgraph
- **WHEN** the user converts a flowchart with a box in a subgraph that is in another subgraph
- **THEN** the board has a frame in a frame, the box is in the inner one, and all three move with the outer one

### Requirement: Say what is different
When the shapes do not show everything as the diagram did, one message SHALL say what: how many boxes took the
nearest shape, how many arrows have one colour for two, and what was left out, such
as links, icons, pictures, diagrams inside boxes and colours of subgraphs, which every look but Plain gives them. Otherwise there SHALL be no message.

#### Scenario: Told what was left out
- **WHEN** the user converts a flowchart with a `click` link, an icon in a label and a box of the shape "bolt"
- **THEN** one message names the links, the icons and one box with the nearest shape

#### Scenario: Nothing to tell
- **WHEN** the user converts a flowchart of plain boxes and arrows
- **THEN** no message appears

#### Scenario: Subgraphs of a look
- **WHEN** the user converts a flowchart in the look Board with a subgraph
- **THEN** the message says that the colours of subgraphs were left out
