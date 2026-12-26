# ADR-6J68EGTA: A frame has the fill and the outline of a shape, by the same names, and a thin edge as long as its outline has no width

**Context.** A frame was always white with a thin grey edge that is one screen pixel at every zoom. For the dark or
coloured screen of a mockup people laid a rectangle into it, which is in the way of every drag and does not grow with the
frame (issue #532). Boards that exist have to look as they did, and new frames too. In a room two people can change the
fill and the outline of a frame at once, and the last value of each property wins (ADR-6HM0645P).

**Decision.** A frame can have `fill`, `gradient`, `outline`, `color` and `width`, with the names and values a shape has. What it
looks like without them differs: without a `fill` it is white, so no fill is the word `none`, and without a `width` it has the thin edge.

Whatever changes the outline, its colour, its width or its line style, gives it a width, 1 at first, and from then on it grows with the zoom.
A frame that arrives with a colour or a line style and no width gets that 1 when it is read, by the app and the agent's tool alike. The
kind Thin, between None and Plain in the popup of Outline, takes the three properties away and so brings the thin edge back.

The app reads the look of a frame as that of a rectangle (`asRect` in `frameLook.ts`). So None counts as the outline only while there
is a fill, as for shapes (ADR-6J3V3P0S), and gradients, the popups and the copied style follow the same rules. Corners and a shadow would
come in there too, as `radius` and `shadow`.

What a click or a drag does in a frame does not depend on its fill. Ends of connectors stop at the outer side of the outline, also
without a head, since a frame is no solid thing a line could run into. A style picked for frames alone does not become that of new
objects. The quick bar has only the fill, and leaves the frames alone when other objects are selected with them.

**Alternatives.** A width of 0 for the thin edge: in the field for the width a 0 means no outline. A property of its own
for the thin edge: two properties could then disagree after two people's changes. Without `fill` no fill, as for shapes, and
white written into every frame: older boards would need a migration, and a frame of an older app in a room would lose its white.
A rectangle as the frame's background that is locked to it: one more object in the hierarchy, in exports and for the agent.

**Consequences.** The file format goes to version 21, that of malzeit 0.16.0. What lies behind a frame without a fill is seen but not
picked by a click. The agent's tool has the width of a frame's outline too, with shared cases in `testdata/texts/`.
