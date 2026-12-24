# ADR-6J34SAMD: An end goes onto the nearest connection point of any object, and a recognised line as one drawn with the line tool

**Context.** An end within 12 screen pixels of a connection point goes onto it (ADR-6HXW913W), but only one
object was asked: the one under the end, or the topmost near it. A box in a larger box, or one of two boxes side by
side, was missed (issue #370). At a frame's edge the points of what lies there went before the frame's own (ADR-6HYDBT6B).
Lines recognised from the pen stuck to what they were on, without the points (issue #396).

**Decision.** All objects are asked, and the nearest connection point or centre within reach wins, whichever object it belongs to, a
frame included. Of points at one place, that of the object the end is on wins, then that of the object drawn last. A point that a
frame covers is out of reach. Without a point in reach an end sticks as before, to the topmost object there. Both ends of a line
recognised from the pen, live or with Tidy up, follow the same rule. On the object a connector was dragged from, only
what lies on that object takes the end.

**Alternatives.** The topmost object first and others only when it has no point in reach: between two boxes the end
would pass over the nearer point, and the order of drawing, which nobody remembers, would decide. The
smallest object first: it helps for a box in a box, and not for two side by side. For the pen, keys that switch the
points off as with the line tool: the pen reads no keys, and Ctrl+Z gives the stroke back.

**Consequences.** Which point an end goes to can be seen on the board, and the filled point shows it before the
release. An end meant for a place in one box can go to a nearer point of the box beside it; Ctrl prevents it. At a
frame's edge the frame's own point wins where it is nearer. Boards that exist stay as they are, as the rule is asked only when an
end is drawn or moved.
