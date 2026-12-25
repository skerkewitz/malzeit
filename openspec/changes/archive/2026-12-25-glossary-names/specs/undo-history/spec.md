# Spec Delta

## MODIFIED Requirements

### Requirement: One change for a connected object
Adding an object and the connector to it, by a click on a connect dot or from the menu at an arrow's end (see
`connect-from-dots`), SHALL be one change. The text written in it afterwards SHALL be a change of its own.

#### Scenario: Undo a connected copy
- **WHEN** the user clicks a connect dot of a rectangle, types "Two", presses Escape and then Ctrl+Z twice
- **THEN** the first Ctrl+Z empties the copy, and the second takes away the copy and its connector together
