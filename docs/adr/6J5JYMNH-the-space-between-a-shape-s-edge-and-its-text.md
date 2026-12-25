# ADR-6J5JYMNH: The space between a shape's edge and its text gives way in small shapes

**Context.** The space between a shape's edge and its text was 8 units on every side, whatever the size of the shape.
In a box 22 high that left 6 for the text. A box of 44 scaled to half its size (ADR-6J4X1K7F) therefore showed its text
much smaller than half, and a box resized to that height always had (issue #488).

**Decision.** The space is 8 units where the shorter side of the shape's box is 44 or more, and 8/44 of the shorter side
below that. It is the same on all four sides and for every kind of shape. The parts of the text area that already count on
that space, at round corners, a person's shoulders and sloped sides, count on the smaller one.

The shorter side counts, and not the height alone: only then do the space and the text area of a small shape keep their
proportions when it is scaled, also in a narrow one, and also where the text wraps.

Nothing is stored. The space follows from the box, so a shape that was resized looks like one that was scaled to the
same box and whose text shrinks. The place a polygon's text is put into is still chosen by the same least width of 40, so
that no text on an existing board moves into a smaller place.

**Alternatives.** The space as a length of the shape, scaled like its line width: a new property and a new version of the
file format, and shapes that were only resized would keep their tiny text. The height alone as the measure: a narrow shape
would have the same fault from the side, and a low one scaled down would wrap its text in other places. A share of the side
at every size: text in all large shapes on existing boards would change.

**Consequences.** Text in small shapes on existing boards is somewhat larger. A shape between 44 and 88 scaled to half has its
text somewhat smaller than half, as its space stays 8 until its shorter side is 44. While a low shape gets
taller, the width for its text gets slightly smaller, so a growing shape can come out a line higher than it had to. The rule is in the agent's tool a
second time (ADR-6J145SFH). Notes keep their fixed space.
