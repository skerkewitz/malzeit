# Tasks

The prototype, kept on the developer's machine until the merge, is the reference for how it should
feel. Its code is a starting point and is not merged.

## 1. The source of a mind map

- [x] 1.1 `web/package.json`: `@mermaid-js/diagram-mindmap` pinned to 13.0.0 (`npm ci` and `npm run knip` pass)
- [x] 1.2 `web/src/engine/mindmap.ts`: read the nodes; add, rename, remove, move, order and reshape them; `web/tests/mindmap.test.ts` covers every action on the root, a branch and a leaf, comments, classes and icons, tabs and uneven indentation, repeated names, every shape into every other, and names with Mermaid's characters
- [x] 1.3 Reading and writing the colours in the settings; unit tests cover no settings, other settings, other indentation, comments, flow style, and taking everything out again
- [x] 1.4 `web/src/engine/mermaid.ts`: malzeit's colours for coloured mind maps and the larger corner radius; unit tests check that other diagrams keep their configuration

## 2. The engine

- [x] 2.1 `drawSource` and `revertEdit` with the edit session; unit tests check one step for a series of changes, none after taking back, the root's place, connectors stuck to the map, and a source that cannot be drawn
- [x] 2.2 Decision record "A UI editor for a Mermaid diagram is a layer over its drawing that edits the source"; it amends ADR-6HKVVHXA (`python3 dev/check_adr.py` passes)

## 3. The editor on the board

- [x] 3.1 `web/src/ui/MindmapEditor.svelte`: open, select, close; the browser tests for the scenarios of opening, closing and selecting pass
- [x] 3.2 Adding, naming, removing, moving and ordering; the browser tests for their scenarios pass, also with keys pressed without waiting for the drawing
- [x] 3.3 Shapes, Edit source and Done in the quick bar, Edit mind map in the bar and the More menu; the scenarios of `quick-bar` pass
- [x] 3.4 The line of keys at the bottom; the scenario of `page-layout` passes
- [x] 3.5 Undo and redo while the editor is open; the scenarios of `undo-history` pass
- [x] 3.6 A map of 200 nodes: measure one key while naming and write the number into the pull request; draw after a pause if it is above 100 ms

## 4. Colours and the toolbar

- [x] 4.1 The colours in the inspector; the scenarios of `inspector` pass
- [x] 4.2 The row of diagram types with its six examples; the scenarios of `tool-selection` and `mermaid-diagrams` pass, and every example is drawn without an error
- [x] 4.3 README key table, `docs/missing-features.md` and `docs/ui-philosophy.md` say what is built

## 5. Together

- [x] 5.1 Two people in a room: the scenarios of "Others change the map" pass
- [x] 5.2 The first page load does not grow by the parser: compare the size of the entry file before and after
- [x] 5.3 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
- Remove the branch and worktree of the prototype after the merge.
