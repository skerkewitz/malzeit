# Spec Delta

## ADDED Requirements

### Requirement: One change for a shape's text or kind
Writing in a shape, from opening it for writing to finishing it, SHALL be one change, together
with the height a growing shape gains. Changing the kind of the selected shapes SHALL be one
change.

#### Scenario: Undo the text in a shape
- **WHEN** the user writes "API" into a rectangle, finishes and presses Ctrl+Z
- **THEN** the rectangle is empty again and still on the board

#### Scenario: Undo a change of kind
- **WHEN** the user turns a rectangle into a cloud and presses Ctrl+Z
- **THEN** the rectangle is back
