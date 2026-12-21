# Design

What lasts is in ADR-6HRMMRE9 (a relation is a property of the dependent object) and in the new record
on frames.

- **The middle decides.** An object is in the frame the middle of its box is in, a group as a whole. It
  is one rule for drawing, moving, pasting and resizing, and easy to predict at an edge.
- **A frame is picked by its title or its edge.** A press inside is for what the frame holds: a box or a
  lasso, a pen stroke, a note. A frame that took presses everywhere would be in the way of drawing.
- **A resize moves only the edge.** What the frame no longer covers leaves it, what it now covers joins.
  Selected together with its contents, all of it scales, as any selection does.
- **Moving over something takes nothing in.** Else a frame on its way across the board would collect
  everything it passes over at its end.
- **The title keeps its size on the screen**, so a board seen from far away still says what is where. It
  is cut to the frame's width, so that titles of neighbours never overlap.
- **Remove frame shares its key with Ungroup**, Ctrl+Shift+G: both take apart what holds the objects
  together and leave the objects.
- **The quick bar has the grid**, since the board's own grid button at the bottom left is another grid.
- **After drawing a frame the Select tool is active** with the frame selected: a second frame straight
  away is rare, naming or filling it is what comes next.
- **Exports** draw the edge and the title, not the grid, as for the board. One frame is exported by
  selecting it.
- **Not built:** frames in frames (they can come later without a change to old boards), cutting off what
  sticks out, connectors that stick to a frame, and a colour for frames.
