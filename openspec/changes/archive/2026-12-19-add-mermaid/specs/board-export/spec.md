# Spec Delta

## MODIFIED Requirements

### Requirement: SVG
An SVG SHALL be measured in board units and draw every object as a vector shape: strokes with
the same curve as on the board, lines, arrows with their heads, rectangles, ellipses and notes
with their colours and widths. Texts and the texts of notes SHALL be SVG text in the board's
font, broken into the same lines as on the board, and a note's text SHALL stay inside the note.
A Mermaid diagram SHALL be the vector drawing Mermaid makes, with its labels as text, scaled to
the diagram's box.

#### Scenario: Text stays text
- **WHEN** the user exports a note with the text "Login service" as SVG
- **THEN** the file holds "Login service" as text, inside the note's area

#### Scenario: Shapes
- **WHEN** the user exports a red thick rectangle and a blue arrow as SVG
- **THEN** the file draws a red rectangle with a stroke 6 units wide and a blue arrow with its head

#### Scenario: A diagram in an SVG
- **WHEN** the user exports a Mermaid diagram with the boxes "Start" and "End" as SVG
- **THEN** the file holds "Start" and "End" as text, inside the diagram's area
