# Proposal

## Why

The top bar holds everything with the same weight: ten tools, six colours, three widths, the
recognition switch, Mermaid, open, save, export, share, leave, undo and redo. Things used every
minute sit beside things used once a session, and the bar has no room for the shape and
connector properties the second version brings. The inspector is useful for few objects and
looks like a web page, and the zoom percentage alone at the bottom right looks lost. Four
prototypes were compared on screen (branches `ui-a-sketch`, `ui-b-floating`, `ui-c-docked`,
`ui-d-hybrid`); the owner chose D, which combines the best parts of the other three.

## What Changes

- The tool bar at the top centre holds only the tools, Mermaid and the recognition switch, and
  shows each tool's key on its button.
- A menu at the top left holds Open, Save, Export and New board (New room in a room), each with
  its shortcut. The board's name sits beside it and is renamed there.
- The bottom left holds zoom out, the zoom percentage, zoom in, undo and redo.
- The inspector on the right gets a compact look and a header with the people in the room
  ("Only you" outside a room), Share and its collapse button. It shows the style for the
  selection or for new objects, the details of what is selected, and the room's link with Copy,
  New room and Leave. Collapsed, it becomes a small bar at the top right with the people, Share
  and a button to open it again. **BREAKING** for the specs: colours, widths, Open, Save,
  Export, Leave, undo and redo leave the toolbar; the board's name leaves the inspector.
- New: a quick bar above the selection with its colours, widths or note colours, Details for
  an image, Edit source for a diagram, and Delete. It has a grip to move it and a pin. A pinned
  bar, or a popover pinned from it, stays tied to its own objects until it is unpinned, a tool
  other than Select or Lasso is picked, or its objects are deleted. Popovers and the source
  editor open beside the selection, never over it.
- New document `docs/ui-philosophy.md` with the principles behind the layout, and a decision
  record for the layout.

## Capabilities

### New Capabilities
- `page-layout`: where the controls are on the page, the menu, and the board's name at the top
  left.
- `quick-bar`: the bar at the selection, its popovers, moving and pinning them, and where they
  open.

### Modified Capabilities
- `tool-selection`: the toolbar shows the tools' keys and no longer holds colours, files, room
  or undo controls.
- `canvas-navigation`: zoom out and zoom in buttons beside the percentage; the canvas fills the
  window beside the inspector as before.
- `undo-history`: the undo and redo buttons move to the bottom left.
- `board-files`: Open, Save and New board are in the menu; the board's name is given at the top
  left.
- `board-export`: Export is in the menu.
- `inspector`: header with people, Share and collapse; sections for style, details and the
  room; no board name; the collapsed inspector becomes a small bar.
- `drawing-style`: colours and widths are offered in the inspector and the quick bar instead of
  the toolbar.
- `sticky-notes`: note colours likewise.
- `rooms`: Share is in the inspector's header; the people show there; Leave and New room are in
  the inspector's room section.
- `mermaid-diagrams`: the source editor also opens from the quick bar, and opens beside the
  diagram.

## Impact

- Code: `web/src/ui/` is largely rewritten (App, Toolbar, Inspector, PeopleRow, new menu,
  quick bar, bottom bar and placement helpers); `web/src/engine/engine.ts` gets small methods
  for the quick bar (bounds of objects, restyling and deleting given objects). The prototype on
  `ui-d-hybrid` is the starting point.
- Browser tests: many tests click the old toolbar or the inspector and need new locators.
- No change to the file format, the server or room messages.
- Documents: new `docs/ui-philosophy.md`, a new record in `docs/ADR.md`, and `README.md`,
  `CLAUDE.md` where they list the documents.
