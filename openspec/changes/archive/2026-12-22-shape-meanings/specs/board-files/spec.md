## ADDED Requirements

### Requirement: Meanings of shapes in a file
A file SHALL hold the meaning of each shape that has one. Shapes of a file saved before format version 16
SHALL open without a meaning and look as they did. The same SHALL hold on the clipboard, in what the
browser keeps, and in a room. A file with a meaning malzeit does not know SHALL NOT open.

#### Scenario: Meanings come back
- **WHEN** the user saves a board with a step, a decision and a person and opens the file again
- **THEN** each shows the same meaning when it is selected

#### Scenario: An old diamond
- **WHEN** the user opens a file saved by malzeit 0.7.0 with a diamond
- **THEN** the inspector shows the plain diamond as chosen
