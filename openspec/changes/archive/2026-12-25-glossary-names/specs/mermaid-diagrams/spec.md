# Spec Delta

## MODIFIED Requirements

### Requirement: Insert a diagram of another type
A type picked among the diagram types of the tool option bar (see `tool-selection`) SHALL add a diagram with a short
example of that type as its source, placed and selected as with `M`. The source editor SHALL open,
for a mind map the mind map editor (see `mindmap-editor`). A new mind map SHALL have only the root
"Topic" and be coloured by depth.

#### Scenario: Insert a sequence diagram
- **WHEN** the user clicks the Mermaid button and then Sequence in the tool option bar
- **THEN** a sequence diagram appears in the middle of the board, it is selected, and the source editor is open

#### Scenario: Insert a mind map
- **WHEN** the user clicks the Mermaid button and then Mind map in the tool option bar
- **THEN** a mind map with only the root "Topic" appears in the middle of the board, coloured by depth, and the mind map editor is open with the root selected
