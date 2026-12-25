# ADR-6HRP3AY2: A connector is one object whose look is optional properties, and its curve is one bend distance

**Context.** Up to file format version 4 the board had two object types for connections, `line`
and `arrow`, both straight with two ends that can stick to another object (ADR-6HRMMRE9).
Issue #77 asks for one connector with a head at either end in several shapes, solid, dashed or
dotted, straight, elbow or curved. A prototype settled how it feels: the route is chosen, a
handle in the middle bends it, and the bend stays when the objects at its ends move. In a room
every property is set on its own and the last value wins (ADR-6HM0645P); anything that follows
from other objects is derived on every board, never sent (ADR-6HRMMRE9). Shapes will need curves
too, so the way a curve is held should suit both.

**Decision.** A connector is one object type, `connector`, with its two ends, colour, width and
bindings as lines had, and five optional properties left out at their default: `startHead` and
`endHead` (one of seven head shapes; left out for none), `dash` (`dashed` or `dotted`), `route`
(`elbow` or `curve`) and `bend`. `bend` is one signed distance in canvas units: how far the
middle of a curve lies off the straight line between the ends, to the left of the way from start
to end, the curve being the one quadratic Bézier through that point; for an elbow, how far its
middle segment lies from the middle between the ends. The corners of an elbow, the curve, and
the point where a connector stops at its target's outline are derived from the ends, the
bindings and `bend` on every board. Format version 5 holds connectors; `line` and `arrow` of
every older version, files and rooms alike, are read as connectors, an arrow with an open arrow
at its end. A head changed to none on a connector that had one is set to `"none"` rather than
removed, because on an `arrow` an older malzeit left in a room a missing end head means an open
arrow.

**Alternatives.** Keeping `line` and `arrow` as types with the new properties: every rule and
check would name both, and an arrow without a head would still be called an arrow. A list of
bend points, as Excalidraw keeps: the points would have to be moved when a target moves, a
change that every browser would send and that would race (ADR-6HRMMRE9), and a list set whole
loses a colleague's edit made at the same time. A bend as a share of the connector's length:
the curve grows deeper as an end moves away, which looked wrong in the prototype. Elbow corners
stored as points: the same problem as bend points.

**Consequences.** A connector bends once; S-curves, several bends and routing around objects
would be further optional properties. The connector's look is five independent properties, so
two people changing a head and the route at once both keep their change. Malzeit with format 4
and older refuses version 5 files, as for every new version (ADR-6HRH9KN6). A head of `"none"`
can appear in a room's server copy; reading drops it from connectors, so files keep the short
form. Shapes can use the same quadratic curve when they get curved sides. This amends
ADR-6HK9Y5RS, which says what the board's objects are.
