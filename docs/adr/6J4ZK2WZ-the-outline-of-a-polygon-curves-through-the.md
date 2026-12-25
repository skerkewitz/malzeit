# ADR-6J4ZK2WZ: The outline of a polygon curves through the corners marked smooth

**Context.** The area under an envelope or a filter curve, a wave, a drop and many icons need curved sides (issue #419). A polygon
holds its corners as shares of its box, and its sides are straight (ADR-6J0Z795P). A curved connector already runs through its
control points as a smooth line, and people know how that behaves.

**Decision.** Each corner of a polygon is sharp or smooth. `corners` stays as it is, and a further property, `smooth`, lists the
places of the smooth ones in it, counted from 0 in ascending order. It is left out when all are sharp. This is part of format version 20.

- A side with a smooth corner at one of its ends is the centripetal Catmull-Rom curve of the connectors, through the corner
  before it, its two corners and the one after it. A sharp corner ends the curve as the end of a connector does. A side between two
  sharp corners is straight.
- The curve is worked out from the corners' places on the board, not from the shares. Moving one corner changes the box, and with it the
  shares of all; worked out from those, sides far from the moved corner would change their form.
- The box stays the one around the corners. Shares, position and size, resizing, snapping and aligning go by it. The curve can run
  out of it a little, and that counts wherever it matters what is drawn: for clicks, connectors, the text, the exported area, the selection
  box and the lasso, and for what a frame hides.
- `smooth` counts as part of the place and size, like `corners`, so that two changes that meet in a room never mix the corners of one
  with the marks of the other. A place beyond the last corner is kept and not drawn.
- Which corners are smooth is no style: copying a style and new shapes leave it alone.

**Alternatives.** Bezier handles: exact, but slow with a mouse and one more thing to explain. A third value in each corner: every
reader of `corners` would have to change, and older boards would have two forms. One switch for the whole polygon: no filter curve with a
flat bottom. The box around the curve: moving a corner would need the box to be found backwards from the curve, and each switch of a corner
would change every share.

**Consequences.** Stretching a curved polygon can change the form of its curve a little, and a frame of the selection can be cut by it.
Two sides can cross each other where corners lie close; the even-odd rule of the fill holds there too. What asks for a shape's box and means
what is drawn has to ask for the drawn one. The agent's tool works the curve out a second time, checked by the shared cases.
