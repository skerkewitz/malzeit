## MODIFIED Requirements

### Requirement: SVG
An SVG SHALL be measured in board units and draw every object as a vector shape: strokes and
connectors along their paths on the board with heads and dashes, shapes of
every kind with their fill and outline style, and notes, all in their colours and widths. Texts
and the texts of notes and shapes SHALL be SVG text in the board's font, in the same lines and
size as on the board. A Mermaid diagram SHALL be the vector drawing Mermaid makes, with its
labels as text, scaled to the diagram's box.

#### Scenario: Text stays text
- **WHEN** the user exports a note with the text "Login service" as SVG
- **THEN** the file holds "Login service" as text, inside the note's area

#### Scenario: Shapes
- **WHEN** the user exports a red thick rectangle and a blue arrow as SVG
- **THEN** the file draws a red rectangle with a stroke 6 units wide and a blue arrow with its head

#### Scenario: A diagram in an SVG
- **WHEN** the user exports a Mermaid diagram with the boxes "Start" and "End" as SVG
- **THEN** the file holds "Start" and "End" as text, inside the diagram's area

#### Scenario: A filled dashed diamond with text
- **WHEN** the user exports a diamond filled light red with a dashed outline and the text "ok?" as SVG
- **THEN** the file draws the diamond filled light red with a dashed outline, and holds "ok?" as text inside it

#### Scenario: A dashed curved connector
- **WHEN** the user exports a dashed curved connector with a hollow diamond at its start as SVG
- **THEN** the file draws the connector as a dashed curve with an outlined diamond at its start
