# ADR-6J5CE14V: A polygon is a kind of shape whose corners are shares of its box, and each corner is sharp or smooth

**Supersedes.** ADR-6J0Z795P

**Context.** malzeit draws a fixed list of shapes. A form of one's own could only be put together from lines, which
hold no fill and no text (issue #324). Shapes have a box, and resizing, the frame of the selection, snapping,
connectors that stick, text and the tidying commands all work from it (ADR-6J5CE0X0). Strokes hold their points as
places on the board (ADR-6HRH9JCS), connectors their control points relative to their ends (ADR-6J5CE00R). In the
first record on this all sides of a polygon were straight; now they can curve (ADR-6J4ZK2WZ).

**Decision.** A polygon is a kind of the object `shape`, `polygon`, with the property `corners`: a list of 3 to 100
pairs `[x, y]`, each a share of the box from 0 to 1. The sides join the corners in their order, and the last to the
first. A side between two sharp corners is straight; how one with a smooth corner runs, and how smooth corners are
stored, is in ADR-6J4ZK2WZ.

A polygon without `corners` cannot be drawn and is refused; `corners` left on another kind, as when two changes meet
in a room, are kept and not drawn, as a radius is. The property belongs to the place and size of an object, so it
travels with the box in one patch.

The box is the one around the corners. When a corner is moved, added or removed, the box and all shares are computed
anew. Ends of connectors at the polygon are bound anew in the same change, so that they do not slide with the box.

Where sides cross, the even-odd rule says what is inside, for the fill, for clicks and for connectors.

The text goes into the largest upright rectangle inside the outline, found on a grid of cells rather than exactly.
Without a rectangle of a tenth of the box each way the text gets the whole box.

**Alternatives.** A type of object of its own: everything that shapes can do would have to be told about it. Corners
as places on the board: every move and resize would rewrite all of them, and a move by one person and a new corner by
another would not fit together. The name `points` for the property: strokes have it, as a flat list that travels as
compact text. An exact largest rectangle: slow for many corners, for a difference nobody sees.

**Consequences.** Moving and resizing a polygon change only its box. Moving one corner sends all corners, so of two
people who move different corners at the same time one wins. The rectangle for the text can be a little smaller than
the largest there is.
