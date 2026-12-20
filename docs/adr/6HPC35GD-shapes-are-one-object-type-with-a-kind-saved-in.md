# ADR-6HPC35GD: Shapes are one object type with a kind, saved in the oldest format that holds the board

**Context.** ADR-6HK9Y5RS made rectangles and ellipses objects of their own types, `rect` and
`ellipse`, with an outline only. The second version adds diamonds, rounded boxes, cylinders and
clouds, fills, dashed and dotted outlines and text inside shapes, and a drawn shape has to
switch to another kind. An object's `type` never changes once it exists: patches leave `id`
and `type` alone in the browser and on the server, so that changes from several people merge
property by property (ADR-6HM0645P). Colleagues may still run malzeit 0.1.0 or 0.2.0, which
refuse a file whose format version is higher than theirs.

**Decision.** Every shape is an object of type `shape` with a `shape` property for its kind
(`rect`, `ellipse`, `diamond`, `roundrect`, `cylinder`, `cloud`) and optional `fill` (any
`#rrggbb` or `#rrggbbaa`), `outline` (`dashed` or `dotted`), `text`, `textSize` and `fit`
(`grow` or `overflow`); a property at its default is left out. Changing the kind is a change
of the `shape` property. Old `rect` and `ellipse` objects are read as shapes of that kind,
from files, the clipboard and rooms. A board is written in the oldest format that holds it:
when every shape is a rectangle or ellipse without fill or text and with a solid outline, they
are written as `rect` and `ellipse` in format version 1, or 2 with images; otherwise the board
is written in version 3 with `shape` objects and, for images, the `images` table of version 2.

**Alternatives.** One type per kind, with a change of kind made as removing the old object and
adding a new one: that loses the ends stuck to it and lets another person's undo bring the old
object back. Letting patches change `type`: that changes a rule the server and every reader
rely on. Always writing version 3: simpler, but every board saved after the upgrade, also one
with nothing new on it, would no longer open in 0.2.0.

**Consequences.** Kind, fill, outline, text, text size and fit merge as separate properties
when two people change one shape. A board that uses nothing new still opens in 0.1.0 and
0.2.0; one that does is refused there as written by a newer malzeit. Each kind's outline is
described once and used for drawing, hit testing, connectors and export. This amends
ADR-6HK9Y5RS.
