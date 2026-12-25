# ADR-6J41HDEM: A text at an angle is written upright, and what grows at an angle keeps its own upper left corner

**Context.** Shapes and texts turn as images do (issue #279, ADR-6J3VPXSA). Both have words that people write in a field of the
page, over the canvas. An object turns about the middle of its box, and the box of a text, like that of a shape that grows, follows from its
words: with every letter the middle moves, and with it all of an object at an angle.

**Decision.** While the words of something at an angle are written, the field is upright: at the middle of the text, or of the place the text
has in the turned shape, and at the size the text has. The object's own drawing of its words hides meanwhile, as always, and a shape stays
at its angle. When writing ends, the words are at the angle again.

Whatever changes the size of a shape or text at an angle leaves its upper left corner, as seen in its own upright directions,
where it is on the board: writing, another size, font or width, a style that is pasted. The change is made in the object's own terms,
and its place then follows (`keptInPlace` in `web/src/engine/transform.ts`). A label written upwards grows upwards and does not leave the
table beside it. How a text fits, wraps and lets its shape grow is worked out in the box before the turn.

**Alternatives.** A field turned with CSS: the caret and the selection of a turned field are hard to follow at a free angle, browsers draw them
differently, and reading sideways is what the writer should not have to do. The middle stays where it is: nothing to calculate, but a label moves into
what is beside it with every word.

**Consequences.** Another text of an object at an angle is also another place for it, so both travel in one change. Two people who move and
write the same label at the same moment can leave it a little off where either wanted it. A new kind of shape needs nothing for this; code that
changes the size of a shape uses `resized` or `grown` in `shapes.ts`. The tool of the coding agent keeps the corner of a text as well, by its
estimate of how large that is.
