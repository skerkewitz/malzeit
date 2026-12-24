## ADDED Requirements

### Requirement: A style that is ready late
A look chosen for diagrams, and a pasted style with a look, wait until Mermaid has drawn the diagrams in it. The whole
style SHALL then be applied as one change of its own, and during a drag or a stroke when that ends, also when it is
given up. It SHALL leave the tool, the selection, an open field and what the user is doing as they are.

#### Scenario: Drag while a look is on its way
- **WHEN** the user chooses the look Mermaid for a diagram and is dragging the diagram when it is drawn
- **THEN** the diagram has the look where it is let go, and undo takes back first the look and then the move

#### Scenario: Draw while a pasted style is on its way
- **WHEN** the user pastes the style of a red rectangle and a diagram onto others and is drawing a stroke when it is ready
- **THEN** after the stroke the other rectangle is red and the other diagram has the look, in one step, and the pen is still active

### Requirement: What a late style is applied to
A style that is ready late SHALL be applied to the objects as they are by then, without those that were deleted or
locked meanwhile. Of several styles for the same object, the one asked for last SHALL win. When another board is open
by then, the style SHALL NOT be applied there.

#### Scenario: Two looks on their way
- **WHEN** the user chooses the look Mermaid for a diagram in Board and pastes the look Board onto it before the first is drawn
- **THEN** the diagram ends in the look Board

#### Scenario: Others change diagrams while a look is on its way
- **WHEN** Anna chooses a look for three diagrams in a room, and while she draws a stroke Stefan changes the source of one, deletes one and locks one
- **THEN** after the stroke the first has the look at the size of its new source, the second stays deleted and the third keeps its look

#### Scenario: Open a file while a look is on its way
- **WHEN** the user chooses a look for a diagram and opens a file with the same diagram before it is drawn
- **THEN** the diagram of the opened board keeps its look
