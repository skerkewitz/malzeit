## MODIFIED Requirements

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
