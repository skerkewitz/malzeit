# shapes-to-mermaid Specification

## Purpose

The way from a flowchart drawn with shapes and connectors to one in Mermaid's text, for a README, a wiki
or a pull request.

## Requirements

### Requirement: Convert to Mermaid
Convert to Mermaid (see `quick-bar`) SHALL add a Mermaid flowchart made from the objects and what the frames
among them hold, and leave those as they are. It SHALL stand to their right, or below, left or above where that
is free, be the only selected object and be in view, unless the user went on meanwhile (see "What is
ready late" in `clipboard`). Adding it SHALL be one change. When Mermaid cannot draw it,
or its source is too long, nothing SHALL be added and a notice SHALL say so.

#### Scenario: A flowchart drawn on the board
- **WHEN** a box "Check order", an arrow to a diamond "In stock?" on its right and the diamond are selected, and the user chooses Convert to Mermaid
- **THEN** a flowchart from left to right with both boxes and the arrow stands to the right of the shapes, it is selected, and the shapes are unchanged

#### Scenario: Undo the conversion
- **WHEN** the user converts shapes and presses Ctrl+Z
- **THEN** the diagram is gone and the shapes are as they were

#### Scenario: No room on the right
- **WHEN** another object lies right of the shapes and the user converts them
- **THEN** the diagram stands below them

### Requirement: Boxes, arrows and subgraphs
Shapes SHALL become boxes of the same or the nearest shape, and so SHALL sticky notes with a converted connector.
A connector stuck to two of the boxes or frames SHALL become an arrow with its text, with the nearest head, dotted
when dashed or dotted, and thick when about twice as wide as most lines of the selection. Its only head SHALL be at the end it points to. A
frame SHALL become a subgraph, a frame in it a subgraph in that one; an empty one only when an arrow is at it.

#### Scenario: A frame becomes a subgraph
- **WHEN** a frame "Shop" with two boxes and an arrow from a box outside to the frame are converted
- **THEN** the diagram has a subgraph "Shop" with both boxes, and the arrow points at the subgraph

#### Scenario: A sticky note at an arrow
- **WHEN** a box with an arrow to a yellow note is converted, together with a second note
- **THEN** the diagram has the box, the arrow and a yellow box with the first note's text, and not the second note

#### Scenario: Shapes and heads Mermaid lacks
- **WHEN** a cloud with an arrow with a hollow diamond to a rectangle is converted
- **THEN** the diagram has an ellipse, and an arrow with a circle to a box

#### Scenario: A frame in a frame becomes a subgraph in a subgraph
- **WHEN** a frame "Shop" with a box and a frame "Till", which holds another box, is converted
- **THEN** the diagram has the subgraph "Till" inside the subgraph "Shop", each with its box

### Requirement: The source
The same objects SHALL give the same source: boxes in reading order, then arrows, then colours. The direction
SHALL be left to right when most arrows go across, else top down. An id SHALL be made from the first words of the
box's text, be unique and never a word of Mermaid's. Colours SHALL go along as "Colours in the source" says.

#### Scenario: Readable ids
- **WHEN** three boxes "Check order", "End" and "End" are converted
- **THEN** their ids in the source are `checkOrder`, `endBox` and `endBox2`

#### Scenario: Colours go along
- **WHEN** a black box without a fill, a box with a light red fill and a red arrow between them are converted
- **THEN** the diagram shows a light red box with a black outline and a red arrow, and the source has no style for the black box

#### Scenario: Text in a colour of its own
- **WHEN** a red box with a dark fill and white text is converted
- **THEN** the diagram shows a red line and white text

### Requirement: Texts of a converted flowchart
The diagram SHALL show each text as typed, whatever signs it holds, and no text SHALL change anything else in the
source. Of a text read as Markdown, bold, italic, struck-out text, links and lists SHALL be kept; a heading SHALL
be bold, and code SHALL be plain text.

#### Scenario: Signs that mean something to Mermaid
- **WHEN** a box with the text `"end"]; %% #35; <b>` and an arrow with the text `a | b` are converted
- **THEN** the diagram shows both texts exactly so

#### Scenario: Markdown goes along
- **WHEN** a box with Markdown on and the text `**Pack** it` is converted
- **THEN** the diagram shows "Pack it" with "Pack" in bold

### Requirement: One notice for what is left out
After a conversion one notice SHALL say how many of each are left out: connectors that do not join two boxes,
texts at the ends of connectors, notes without a converted connector, texts, pen strokes, highlighter strokes, images and
Mermaid diagrams. When nothing is left out, there SHALL be no notice.

#### Scenario: Something is left out
- **WHEN** a box, an arrow from it to nothing, a pen stroke and a highlighter stroke are converted
- **THEN** the diagram has only the box, and one notice says that it leaves out 1 connector, 1 pen stroke and 1 highlighter stroke

#### Scenario: A note is left out
- **WHEN** a box with an arrow to a note is converted, together with a second note
- **THEN** the notice says that the diagram leaves out 1 note

### Requirement: Colours in the source
A black box with black text and no fill or a white one SHALL have no style in the source, so that it takes the look
of the diagram. A box with another line or fill SHALL have both there, white for no fill. A text and an arrow SHALL
have their colour there when it is not black, and a note SHALL have its colour as fill and outline.

#### Scenario: A box with a coloured outline alone
- **WHEN** a red box without a fill is converted
- **THEN** the diagram shows it with a red outline and white inside, not with the fill of the look

### Requirement: Tables in a converted flowchart
A table in a text read as Markdown SHALL be in the diagram as typed, with its pipes and marks, since Mermaid has no
tables in its texts.

#### Scenario: A table goes along as typed
- **WHEN** a box with Markdown on and the lines "| a | b |", "|---|---|" and "| 1 | 2 |" is converted
- **THEN** the diagram shows the three lines as typed

### Requirement: Polygons in a converted flowchart
A polygon SHALL become a rectangle with its text and colours, since Mermaid has no shape with free corners.

#### Scenario: A polygon becomes a box
- **WHEN** a polygon "Yard" with an arrow to a diamond "Open?" is converted
- **THEN** the diagram has a rectangle "Yard" with an arrow to the diamond

### Requirement: Boxes without an outline in the source
A box without an outline SHALL have its fill in the source and no line, and no fill either when it has none.

#### Scenario: A box without an outline is converted
- **WHEN** a light blue box without an outline and a box with a text alone are converted
- **THEN** the diagram shows the first light blue without a line around it, and of the second only the text

### Requirement: Shapes at an angle in a flowchart
Convert to Mermaid SHALL take a shape at an angle as the upright one, as Mermaid has no angles.

#### Scenario: Convert a turned diamond
- **WHEN** the user converts a decision at 90° and a step with an arrow between them to Mermaid
- **THEN** the diagram has the same source as with both upright

### Requirement: Arcs in a converted flowchart
An arc SHALL become a rectangle with its text and colours, as a polygon does.

#### Scenario: An arc becomes a box
- **WHEN** an arc "Load" with an arrow to a diamond "Full?" is converted
- **THEN** the diagram has a rectangle "Load" with an arrow to the diamond

### Requirement: Gradients in a converted flowchart
A shape with a gradient SHALL become a node filled with the first colour.

#### Scenario: A gradient becomes its first colour
- **WHEN** a box with a gradient from light blue to blue is converted
- **THEN** its node is filled light blue
