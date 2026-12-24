## MODIFIED Requirements

### Requirement: Keys shown while a mind map is edited
While the mind map editor is open, a line at the bottom centre of the board SHALL show its keys:
those for a selected node, while a node is named those for naming, and while one is dragged the one that gives the drag up. It SHALL NOT cover the
controls at the bottom left. A click on it SHALL NOT draw or change the selection.

#### Scenario: The keys change while naming
- **WHEN** the mind map editor is open and the user presses F2
- **THEN** the line shows the keys that finish a name instead of those for a selected node

#### Scenario: The key while a node is dragged
- **WHEN** the user drags a node of a mind map onto another one
- **THEN** the line says that Esc leaves the node where it is, and Escape does that
