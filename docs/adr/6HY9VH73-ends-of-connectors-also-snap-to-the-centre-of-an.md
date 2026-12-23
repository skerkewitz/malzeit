# ADR-6HY9VH73: Ends of connectors also snap to the centre of an object, and heads just touch its outline

**Context.** In a Git flow diagram arrows point at the middle of a circle from any direction and end at its
edge (issue #267). An end dropped in the middle of an object was already drawn only up to the outline, but
nothing showed that, the middle had to be aimed at by eye, and on a small object the four connection points
(ADR-6HXW913W) pulled every end away from it. The tip of a head also lay on the middle of the outline's
stroke, so a head reached into the shape by half its own width, plainly to be seen with wide arrows.

**Decision.** The centre of an object is a fifth place that ends snap to, within the same 12 screen pixels;
the nearest of the five wins, so on a small object each keeps a zone of its own. It is stored as an ordinary
binding, by fractions of the box. An elbow from the centre leaves by the side with the most room to its other
end. The tip of a head stops where its painted end just touches the outer edge of the outline, measured
across the outline, so an arrow that meets it at a slant stops earlier along its way. The place is derived on
each board and not stored.

**Alternatives.** Ending at the centre itself: the head would lie on the shape's text. Moving the tip back by
a fixed length along the arrow: at a slant the head would still reach into the outline. The same distance for
ends without a head: a plain line would then stand beside the box it joins, touching it in one point only.

**Consequences.** Every arrow with a head at an object is drawn a little shorter than before, by half the
arrow's and half the outline's width; files and rooms stay as they are, and an older malzeit draws the same
board with the old tips. An end meant for a place within 12 pixels of the centre needs Ctrl. Where two objects
are so close that there is no room for the distance, and where an arrow comes through its object to a point on
the far side, the tip stays on the outline.
