# ADR-6J3VPXSA: An object at an angle keeps its box as it was and turns about the middle of it

**Context.** Images can be rotated by 90° and freely (issue #162), and texts and shapes follow (issue #279). Until now
every object was an upright box or a list of points, and hitting, snapping, frames, resizing, connectors and the export
rely on that. A room keeps the last value of each property (ADR-6HM0645P), the ends of connectors are
places in the box of what they stick to (ADR-6HRMMRE9), and the coding agent's tool draws by the same rules (ADR-6J145SFH).

**Decision.** An object that can turn has one more property, `angle`: degrees clockwise from 0 to below 360, left out
at 0. `x`, `y`, `w` and `h` stay its box before it turns, and it turns about the middle of that box, also by quarter turns. In a
room the angle travels with the rest of the geometry, so that a turn and a resize at the same moment do not mix.

What asks where the object is (snapping, aligning, frames, the lasso, zoom to an area, the exported area) gets the upright box around the
turned outline. A click and the eraser go by the turned outline itself. What works along the object's own sides (resizing, cropping,
the fractions and connection points of connectors) turns the pointer back about the middle and calculates in the box as it
was. At multiples of 90° all sides are level again, and the object is resized like an upright one.

A type of object is written as if all of its objects were upright. `turnable` (`web/src/engine/objects/turnable.ts`) puts
the angle around its definition: the check, the bounds, the outline, the distance, scaling and drawing. Only images use it so
far. Pen strokes and connectors have no angle; in a selection that is rotated their points turn. Notes, diagrams and
frames stay upright for good, and a selection that holds one cannot be rotated.

An elbow stays level and upright whatever it sticks to: it leaves by the side of an upright box that the turned side is closest to.

**Alternatives.** Swapping width and height for a turn of 90° and an angle for the rest: two ways to say the same, and the
picture inside would still need to know which way up it is. A matrix for each object: it also says skewed and mirrored, which nothing
offers, two people changing it at once mix, and it cannot be read in a file. Storing the turned corners: scaling rounds them until
the box is none.

**Consequences.** File format version 20. Whoever reads `x`, `y`, `w` and `h` of an object as its place on the board is
wrong for a turned one and has to ask `bounds`. An object at any other angle cannot be scaled unevenly from outside and stay a
box, so a selection with one keeps its proportions. A further type needs `turnable` around its definition, and a decision
on what is particular to it, such as how its text is edited. The tool of the coding agent has the same geometry in
`objects.py` and `drawn.py`, with shared cases in `testdata/`.
