# Design

What lasts is in ADR-6HTPMGRK: what things snap to is a setting of the browser.

- **Edges with edges, middles with middles.** An edge does not snap to a middle, or almost every
  place near a board of ten boxes would pull.
- **Reach.** 6 screen pixels, as when an elbow's segments line up. It is a starting value for the
  owner's test, as are the grid's 20 units and the colours of the lines and the grid.
- **What counts.** Strokes and connectors are left out as targets, because handwriting would pull at
  every letter. Locked objects count: a screenshot is worth lining up with. Only objects in view
  count, so nothing snaps to what cannot be seen.
- **Kept proportions.** Only one side can lie on a line, so the nearer one does.
- **The grid's lines are what things snap to**, also when zoomed out, where the squares double.
- **Not built:** snapping to equal gaps while moving. Distribute does it afterwards; the drag can
  learn it later if it is missed.
- **Keys.** Alt with A, D, W, S, H and V as in Figma. Ctrl with Shift and arrows, as in Excalidraw,
  has no keys for the middles. On macOS Option changes the letter typed, so there the place of the
  key counts. G switches the grid.
