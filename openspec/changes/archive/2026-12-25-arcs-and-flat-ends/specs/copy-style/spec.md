## ADDED Requirements

### Requirement: Ends in a style
A copied style SHALL hold whether ends are round or flat, when an object it was copied from shows it. Pasted, it SHALL change arcs and connectors that then
have an end to show. The angles and the hole of an arc SHALL NOT be part of a style.

#### Scenario: Flat ends go along
- **WHEN** the user copies the style of an arc with flat ends and pastes it onto a line and another arc
- **THEN** both have flat ends, and the other arc has its own angles
