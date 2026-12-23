# inspector Delta

## ADDED Requirements

### Requirement: Convert a flowchart from the inspector
For one Mermaid flowchart whose source has no error, the inspector SHALL show a button Convert to shapes below
Open editor, which does what the item in the More menu does (see `flowchart-conversion`).

#### Scenario: Convert from the inspector
- **WHEN** a flowchart is selected and the user clicks Convert to shapes in the inspector
- **THEN** its boxes and arrows are on the board as shapes and connectors
