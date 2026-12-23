# quick-bar Delta

## ADDED Requirements

### Requirement: Convert to shapes in the More menu
For one Mermaid flowchart whose source has no error, the More menu SHALL hold Convert to shapes after Edit
source; it converts the flowchart (see `flowchart-conversion`). For diagrams of other types it SHALL NOT.

#### Scenario: Only a flowchart is converted
- **WHEN** a sequence diagram is selected and the user opens More, and then does the same with a flowchart
- **THEN** only the flowchart's menu has Convert to shapes
