# Spec Delta

## ADDED Requirements

### Requirement: Mind maps in the quick bar
For one mind map, the quick bar and the More menu SHALL hold Edit mind map before Edit source; it
SHALL open the mind map editor with the root selected.

#### Scenario: Open the mind map editor from the quick bar
- **WHEN** a mind map is selected and the user clicks Edit mind map in its quick bar
- **THEN** the mind map editor opens with the root selected

### Requirement: The quick bar while a mind map is edited
While the mind map editor is open, the quick bar SHALL hold only the shapes a node can have, with the selected node's shape pressed, then Edit
source and Done; Edit source SHALL close the mind map editor and open the source editor, and Done
SHALL close the mind map editor. The bar SHALL stay visible while a node is named and hide while a
node is dragged.

#### Scenario: The bar of the mind map editor
- **WHEN** the mind map editor is open with a circle selected
- **THEN** the bar shows the seven shapes with the circle pressed, Edit source and Done

#### Scenario: From the mind map editor to the source
- **WHEN** the mind map editor is open and the user clicks Edit source in the bar
- **THEN** the mind map editor closes and the source editor opens with the map's source
