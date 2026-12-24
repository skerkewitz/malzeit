## MODIFIED Requirements

### Requirement: Name a node
Typing with a node selected SHALL replace its name; F2 and a double-click on it SHALL open the name
as it is. The map SHALL follow while the user types. Enter, Escape and a press elsewhere SHALL
keep the name as typed, and Tab SHALL keep it and add a sub-node. An empty name SHALL bring back the old one, and take a
new node away again.

#### Scenario: Type over a name
- **WHEN** "Food" is selected and the user types "Meals" and presses Enter
- **THEN** the node is called "Meals" and keeps its sub-nodes

#### Scenario: Tab goes on
- **WHEN** the user presses Tab, types "Travel", presses Tab, types "Train" and presses Enter
- **THEN** "Train" is a sub-node of "Travel"

#### Scenario: Escape keeps a name
- **WHEN** "Food" is selected and the user types "Meals" and presses Escape
- **THEN** the node is called "Meals" and is selected, and the mind map editor is still open

#### Scenario: Take back a new node
- **WHEN** the user presses Tab and then Escape without typing
- **THEN** no node was added, and the node that was selected before is selected
