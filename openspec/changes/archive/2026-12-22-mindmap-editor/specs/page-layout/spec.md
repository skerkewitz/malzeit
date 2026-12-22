# Spec Delta

## ADDED Requirements

### Requirement: Keys shown while a mind map is edited
While the mind map editor is open, a line at the bottom centre of the board SHALL show its keys:
those for a selected node, and while a node is named those for naming. It SHALL NOT cover the
controls at the bottom left. A click on it SHALL NOT draw or change the selection.

#### Scenario: The keys change while naming
- **WHEN** the mind map editor is open and the user presses F2
- **THEN** the line shows the keys that finish and take back a name instead of those for a selected node
