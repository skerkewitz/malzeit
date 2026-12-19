# Spec Delta

## MODIFIED Requirements

### Requirement: Style applies to the selection
Picking a colour or width while objects are selected SHALL change the selected objects and
become the style for new objects. A line colour SHALL change every selected object but notes
and Mermaid diagrams, a note colour every selected note. Mermaid diagrams SHALL keep their
look. A width SHALL change the selected strokes, lines, arrows, rectangles and ellipses, and
set the size of selected texts as for new text.

#### Scenario: Recolour a selection
- **WHEN** a black rectangle and a black stroke are selected and the user picks red
- **THEN** both are red, and the next object drawn is red

#### Scenario: Thicker lines
- **WHEN** a thin line and a text of size 16 are selected and the user picks thick
- **THEN** the line is 6 units wide and the text is size 36

#### Scenario: A diagram in the selection
- **WHEN** a black rectangle and a Mermaid diagram are selected and the user picks red and thick
- **THEN** the rectangle is red and thick, and the diagram looks as before
