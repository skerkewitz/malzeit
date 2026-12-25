# ADR-6J5CE00R: A connector is one object, and its way is stored as places relative to its ends

**Supersedes.** ADR-6HRP3AY2, ADR-6HRZN130, ADR-6HS6GHSY

**Context.** Up to file format 4 the board had two object types for connections, `line` and `arrow`, both straight.
Issue #77 asked for one connector with a head at either end, solid, dashed or dotted, straight, elbow or curved. In a
room every property is set on its own and the last value wins (ADR-6HM0645P); what follows from other objects is
derived on every board, never sent (ADR-6HRMMRE9).

The way a connector takes was decided in three steps, each of which amended the one before: first one bend distance,
then a list of control points for straight and curved connectors (issue #117), then segments of an elbow that a user
moves (issue #119). A list of points was rejected at first, because points fixed on the board would have to be moved
when a target moves, a change every browser would send and that would race. Points stored relative to the ends do not
have that problem.

**Decision.** A connector is one object type, `connector`, with its two ends, their bindings, colour and width. Its
look is a set of optional properties, each left out at its default: `startHead` and `endHead`, `dash`, `route`
(`elbow` or `curve`) and more. Everything about its way is worked out on every board from the ends, the bindings and
the properties below: the corners of an elbow, the curve, and the point where a connector stops at its target's
outline.

Straight and curved connectors have `via`, a list of control points `{ t, dx, dy }`, ordered by `t` with `0 < t < 1`.
A point lies at `start + t · (end − start) + (dx, dy)`, so it follows each end by a share of that end's movement, more
the nearer it lies to that end, and its offset stays in canvas axes. Straight means sharp corners at the points, curve
a centripetal Catmull–Rom line through them.

Elbows have `legs`, the inner segments a user moved, from start to end, each `{ axis, t, d }`. A leg runs across its
axis and lies on it at `start + t · (end − start) + d`, with `0 <= t <= 1`; the axes take turns. The corners, the
first and the last segment are derived: a free end meets its leg directly, a stuck end leaves its target on its own
side, with a stub first where that side does not face the leg. With two legs or more, a leg beside a stuck end stays
at least 12 units clear of the target. After a drag, legs that change nothing about the way are dropped, so lining two
segments up joins them.

An elbow without `legs` has one middle segment, and `bend` is how far that lies from the middle between the ends.
Moving it sets `bend`; moving the first or last segment writes `legs` and removes `bend`. An elbow with neither goes
round the two objects it connects (ADR-6J2TJB5P).

`via` and `legs` are one property each in a room, set whole. Changing the route to an elbow drops the control points,
and away from an elbow the legs.

What older versions left is read as follows:

- `line` and `arrow` are read as connectors, an arrow with an open arrow at its end.
- A curve of format 5, with `bend` and no `via`, is read as one point at `t = ½`, `bend` off the line to its left. The
  object is not rewritten when it is read; the first edit of its points or route writes `via` and removes `bend`.
- A head changed to none on a connector that had one is set to `"none"` rather than removed, because on an `arrow` an
  older malzeit left in a room a missing end head means an open arrow.

**Alternatives.** Keeping `line` and `arrow` as types: every rule and check would name both, and an arrow without a
head would still be called an arrow. Points fixed on the board: besides the race, lines double back past old points
once a box moves far. Offsets that turn with the line between the ends: the whole path swings when one box moves round
the other. Each point its own property in a room: a new kind of value in the protocol for the rare case of two people
editing one connector in the same second. Converting an old `bend` when a board is read: a browser's copy of a room's
board would then differ from the server's.

For elbows, corners as points: they go diagonal when a box moves. `via` for elbows too: a leg would not say which way
it runs, and an elbow set at the same moment as a colleague adds a control point would take that point for a segment.
Turning every `bend` into a leg: a change to old boards that gains nothing.

**Consequences.** A connector bends as often as needed, and moving one box changes only the part of the line near it.
Two people who change a head and the route at once both keep their change; two who reshape the way of one connector at
once keep only the last edit. A detour a user gave an elbow does not follow the thing it goes round, which the
connector does not know. A head of `"none"` can appear in a room's copy; reading drops it, so files keep the short
form.
