# Spec Delta

## ADDED Requirements

### Requirement: Mind map edits in the history
In the mind map editor, each action SHALL be one change that can be undone: adding a node together
with naming it, renaming, removing, moving, ordering and reshaping a node. In the inspector, each
choice of what the colours tell apart, each colour picked, however often it changed while picking,
and Reset colours SHALL be one change. A new node that is taken back SHALL leave no change. Undo
and redo SHALL work while the mind map editor is open and SHALL NOT close it.

#### Scenario: Undo a new node
- **WHEN** the user adds a sub-node, names it "Train", confirms and undoes
- **THEN** the node is gone in one step and the mind map editor is still open

#### Scenario: A node taken back
- **WHEN** the user moves a rectangle, opens a mind map, presses Tab, types "oops", presses Escape and undoes
- **THEN** the mind map is unchanged and the rectangle is back in its old place

#### Scenario: Undo a colour
- **WHEN** the user tries several colours for Level 1 in the picker, chooses one and undoes
- **THEN** Level 1 has the colour it had before the picker was opened
