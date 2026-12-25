# flowchart-conversion Specification

## Purpose

What a Mermaid flowchart becomes when it is converted into shapes, connectors and frames, so that it can be
arranged by hand like everything else on the board.

## Requirements

### Requirement: Convert a flowchart
Convert to shapes SHALL add the flowchart of a Mermaid diagram to the board as shapes, connectors and frames,
placed and sized as in its drawing, beside the diagram: to its right, or on another side when only there nothing
is in the way. The diagram SHALL stay as it is. The new objects SHALL all be selected, unless the user
went on meanwhile (see "What is ready late" in `clipboard`). They SHALL be in no group and be one step in the history. Nothing SHALL tie them to the diagram afterwards.

#### Scenario: A flowchart becomes shapes
- **WHEN** the user converts a flowchart of two boxes and an arrow
- **THEN** two shapes and a connector stand to the right of the diagram, all three selected, and the connector sticks to both shapes

#### Scenario: Undo a conversion
- **WHEN** the user converts a flowchart and presses Ctrl+Z
- **THEN** only the diagram is on the board

### Requirement: Boxes become shapes
Each box SHALL become the shape its brackets draw, without a meaning (see `shape-meanings`), and large enough for
its text. A box of a shape malzeit has not SHALL become the nearest one.

#### Scenario: Every shape in brackets
- **WHEN** the user converts a flowchart with a box in each of Mermaid's fifteen pairs of brackets
- **THEN** each becomes the shape of its form, and the stadium a rectangle with full round corners

### Requirement: Subgraphs become frames
A subgraph SHALL become a frame with its title as the name, and hold the shapes in it. A subgraph inside another
one SHALL become a frame in the frame of the outer one.

#### Scenario: A subgraph in a subgraph
- **WHEN** the user converts a flowchart with a box in a subgraph that is in another subgraph
- **THEN** the board has a frame in a frame, the box is in the inner one, and all three move with the outer one

### Requirement: Arrows become connectors
An arrow SHALL become a connector that sticks to the boxes or frames at its ends, with its text on the line, its
heads (arrow, circle, cross or none), solid or dotted, and wider when it is thick. One that bends SHALL become an
elbow that turns where the arrow did. An invisible one SHALL be left out.

#### Scenario: Kinds of arrows
- **WHEN** the user converts a flowchart with a dotted arrow with a text, a thick one, one with a cross and one with two heads
- **THEN** the connectors have that dash, text, width and those heads

#### Scenario: An arrow to a subgraph
- **WHEN** the user converts a flowchart with an arrow from a box to a subgraph
- **THEN** the connector's end sticks to the edge of the frame

### Requirement: Colours of the source
Colours and line widths from `style`, `classDef` and `linkStyle` SHALL be taken over exactly, widths at the scale the diagram is shown at. Dashes
set there SHALL become solid, dashed or dotted, whichever is nearest, without a message. A box's
line and text SHALL each keep their own colour; a text without one SHALL be dark, or white on a dark fill. An arrow
SHALL have the colour of its line for both. What the source gives no colour SHALL have that of the diagram's look.

#### Scenario: Colours from classes and styles
- **WHEN** the user converts a flowchart with a class that fills with #ffd8a8, a `style` with the fill lightblue, and a `linkStyle` with a red line 4px wide
- **THEN** the shapes are filled with #ffd8a8 and #add8e6, and the connector is #ff0000 and twice as wide as the outlines

#### Scenario: A box with two colours
- **WHEN** the user converts a flowchart with a `style` with the fill navy, the stroke gold and the colour white
- **THEN** the shape has a gold outline and white text, and no message appears

#### Scenario: Colours of the look
- **WHEN** the user converts a flowchart in the look Board with two boxes, one with the line `style B fill:#ffd8a8`
- **THEN** both shapes have the look's blue outline, the first its light blue fill and the second the fill #ffd8a8

#### Scenario: Dashes from styles
- **WHEN** the user converts a flowchart with a `style` with the dashes 8 4 and a `linkStyle` with the dashes 2 2
- **THEN** the shape's outline is dashed and the connector dotted, and no message appears

### Requirement: Labels are text
Labels SHALL become text and never part of the page: a line break stays one, other HTML tags go, and characters
written as entities are those characters, for every name and number Mermaid draws as a sign. A name it does not know stays as
written. A label Mermaid reads as Markdown SHALL be Markdown, in which a sign written as an entity is never a mark.

#### Scenario: HTML in a label
- **WHEN** the user converts a flowchart with the label "one<br>&lt;img src=x&gt; <b>two</b>"
- **THEN** the shape's text is "one", a new line and "<img src=x> two", and nothing was requested or run

#### Scenario: Signs in a label
- **WHEN** the user converts a flowchart with a box "x #copy; y", an arrow "a &mdash; b" and a box "#nope; #8594;"
- **THEN** the texts are "x © y", "a — b" and "#nope; →"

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

### Requirement: Boxes without a line
A box whose stroke the source sets to none or transparent SHALL become a shape without an outline when it has a fill or a
text, without a message.

#### Scenario: A stroke of none
- **WHEN** the user converts a flowchart with a `style` with the fill #ffd8a8 and the stroke none
- **THEN** the shape is filled with #ffd8a8 and has no outline, and no message appears
