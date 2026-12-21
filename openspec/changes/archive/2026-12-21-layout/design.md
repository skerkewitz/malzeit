# Design

What lasts is in ADR-6HTW09ZS: a board has one grid for everybody.

- **Edges with edges, middles with middles.** An edge does not snap to a middle, or almost every
  place near a board of ten boxes would pull.
- **Reach.** 6 screen pixels, as when an elbow's segments line up. It is a starting value for the
  owner's test, which it passed, as did the grid's 20 units and the colours of the lines and the grid.
- **What counts.** A pen stroke counts as the box around it, like an image, when it is moved, resized
  or aligned. As a target it counts from 40 screen pixels each way: a drawn circle is worth lining up
  with, but handwriting would pull at every letter. Connectors are no targets. Locked objects count: a screenshot is worth lining up with. Only objects in view
  count, so nothing snaps to what cannot be seen.
- **Keep first in place.** Without it both objects move to a common middle, as in Figma. The switch is
  in the Align menu and not at the bottom left, because it matters only while aligning. Only picking
  one by one makes a first; a box has none, so nothing is guessed.
- **Kept proportions.** Only one side can lie on a line, so the nearer one does.
- **The grid's lines are what things snap to**, also when zoomed out, where the squares double.
- **Not built:** snapping to equal gaps while moving. Distribute does it afterwards; the drag can
  learn it later if it is missed.
- **Keys.** Alt with A, D, W, S, H and V as in Figma. Ctrl with Shift and arrows, as in Excalidraw,
  has no keys for the middles. On macOS Option changes the letter typed, so there the place of the
  key counts. G switches the grid.
