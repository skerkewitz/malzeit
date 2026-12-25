# ADR-6J3Y33PA: Flat ends run on into the outline they stick to

**Context.** All lines ended round. Value rings, scales and the marks of a mock-up need flat ends (issue #414). An end that
sticks to an object stops at the middle of its outline. A round end covers the place where they meet, but a flat one leaves a wedge open
where the outline is slanted or round.

**Decision.** Arcs and connectors take the property `ends` with the value `flat`; round is the default and left out. It
holds for both ends of the object, and for its dashes. It counts only while there is an open end: an arc without a fill that is
not a full ring, or a connector with an end without a head, and never for a dotted line, whose dots stay round. Where it
does not count it is kept, as a radius is.

The line that is drawn for a flat end at an outline runs on in its own direction until both its corners are in the
painted outline, by no more than twice its width. Only the drawing changes: the place of the end, the way of the connector, its texts and
what the agent's tool works out stay as they are.

**Alternatives.** A choice for each end: more to set, for a case nobody asked for. Cutting the end along the outline: right in
theory, but the end would no longer be a plain line for canvas and SVG, and a round outline would need a curved cut. Keeping stuck ends round:
one line with two kinds of ends, and nobody would know why. The square ends of canvas and SVG: they reach half a width
further everywhere, also at free ends, and that is not enough at steep angles.

**Consequences.** One corner of a wide flat end can be seen inside an object it meets at a slant. An end that sticks at its
exact place, or to a frame's edge, is drawn like any other end there.
