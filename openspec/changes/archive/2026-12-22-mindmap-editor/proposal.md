# Proposal

## Why

Mind maps are used while thinking, and their source gets in the way: the structure depends on the
indentation, and moving a branch means indenting all of it again (issue #191, part of the epic
#95). For the other diagram types the source editor is enough; for this one it is not. A
prototype settled how editing on the board should feel.

## What Changes

- A double-click on a mind map opens an editor on the board itself instead of the source editor.
  With a node selected, Tab adds a sub-node and Enter a sibling, typing or F2 renames, Delete
  removes the node with its branch, a drag onto another node moves the branch, and Alt+Up and
  Alt+Down change the order. The mouse can do all of this as well, except the order.
- A node can take any of the seven shapes Mermaid has for mind maps. A new node takes the shape
  of its sibling.
- The inspector colours a mind map by depth, by main branch or not at all, and lets the user
  change each colour. New mind maps are coloured by depth.
- Every action is a small edit of the Mermaid source, which stays the one truth. Shapes and
  colours are Mermaid's own syntax and settings, so they travel with the source.
- The Mermaid button in the toolbar opens a second row with diagram types to insert: Flowchart,
  Mind map, Sequence, State, Class and Entity relationship. `M` adds a flowchart as before.
- Box and rounded box look different: the rounded one gets a larger corner radius.
- The layout stays Mermaid's. Nodes cannot be placed freely, and Mermaid may move a main branch
  to the other side when one is added.

## Capabilities

### New Capabilities

- `mindmap-editor`: changing a mind map on the board: selecting, adding, naming, removing, moving
  and ordering nodes, their shapes, and how the editor opens, follows other changes and closes.

### Modified Capabilities

- `mermaid-diagrams`: inserting from the row of diagram types; the look of coloured mind maps;
  a double-click on a mind map no longer opens the source editor.
- `tool-selection`: the row of diagram types that the Mermaid button opens.
- `selection`: what a double-click on a mind map opens.
- `inspector`: a mind map's colours.
- `quick-bar`: the bar of a mind map, and the shapes while it is edited.
- `page-layout`: the line of keys while a mind map is edited.
- `undo-history`: what one step is in the mind map editor.

No change to `eraser`, `connectors`, `move-and-resize`, `drawing-style`, `clipboard`,
`shared-board`, `board-files` and `board-export`: a mind map stays a Mermaid diagram, saved as its
source and exported as its drawing.

## Impact

- `web/src/engine/`: a new module for the edits of a mind map's source; `mermaid.ts` (colours and
  corner radius), `engine.ts` (showing a source once it is drawn, taking back an open edit).
- `web/src/ui/`: the editor, the colours in the inspector, the row of diagram types, the quick bar.
- `web/package.json`: `@mermaid-js/diagram-mindmap` 13.0.0 as a direct dependency. It is already
  installed and bundled as part of Mermaid.
- `docs/`: README key table, `missing-features.md`, `ui-philosophy.md`, a new decision record.
- No change to the server, the file format or rooms.
