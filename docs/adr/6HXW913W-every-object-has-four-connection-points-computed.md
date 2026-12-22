# ADR-6HXW913W: Every object has four connection points computed from its outline, and ends of connectors snap to them

**Context.** An end of a connector stayed exactly where it was dropped, so arrows met a box a few pixels
beside the middle of its side unless the user aimed with care. Connected diagrams are now drawn from dots
around the selected shape (issue #212), which needs a place on each side where a connector leaves and
arrives. A prototype was tried with the distances.

**Decision.** Every object an end can stick to has four connection points, one per side. A point is where
the line from the middle of the side of its box to the middle of the box first meets the outline. An end within 12
screen pixels of a point goes onto it, with the connector tool, at the handle of an end and from a dot.
Anywhere else an end stays where it is dropped, and with Ctrl or Shift it does so everywhere. The points
are not stored: an end on one has an ordinary binding, by fractions of the box, so the file format and
the messages of a room stay as they are. A point can hold any number of ends.

**Alternatives.** The middles of the box's sides: simpler, but a cloud does not touch its box in all of
them, and an arrow would end in the air beside it. A list of points per kind of shape: a triangle could
have better points than the rule gives it, but no kind here needs that, and such a kind can still override
the rule. Snapping only for connectors drawn from a dot: the same gesture would end differently with
another tool. Only the four points and no free places: an arrow could no longer point at a button in a
screenshot.

**Consequences.** Arrows between boxes line up without aiming. An end meant for a place within 12 pixels
of a point needs Ctrl. An end on a point stays at the same fraction of the box when the object changes
its proportions, so on a cloud it can then lie a little beside the outline, as other ends do.
