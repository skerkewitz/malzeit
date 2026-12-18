# Spec Delta

## MODIFIED Requirements

### Requirement: What counts as one change
Each of these SHALL be one change that can be undone: adding a stroke, shape, text or note;
changing a text; removing a text by emptying it; changing a note's text or colour, from
opening the note to finishing it; one drag of the eraser, with all objects it removed.

#### Scenario: Undo an eraser drag
- **WHEN** the user removes three strokes in one eraser drag and then undoes
- **THEN** all three strokes are back

#### Scenario: Undo a note change
- **WHEN** the user opens a yellow note "one", changes it to "two" and blue, finishes, and undoes
- **THEN** the note is yellow and says "one" again
