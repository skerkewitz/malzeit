# ADR-6J4WBMCP: A gradient goes on from a shape's fill, between two places in shares of its box

**Context.** Mockups of panels, knobs and buttons need fills with light and depth (issue #417). A shape's `fill` is one
colour, and much goes by it: the quick bar, the conversion to Mermaid, the colour of a text, what counts as filled.

**Decision.** `fill` stays a colour and is the first one of a gradient. A second property of a shape, `gradient`, holds how the fill
goes on. It is part of format version 20 and is left out for a plain fill:

```json
"fill": "#f8f9fa",
"gradient": {"kind": "linear", "from": [0.5, 0], "to": [0.5, 1], "stops": [[1, "#ced4da"]]}
```

- `kind` is `linear` or `radial`. `from` and `to` are places in shares of the shape's box, from -10 to 10, and are never the same place.
  A linear gradient runs from one to the other, with lines of one colour at right angles to that way as it is on the board. A radial one has its
  centre at `from` and reaches as far as `to`, measured in shares, so it is a circle stretched with the box.
- `stops` holds the colours after the first, each with its share of the way. For now there is exactly one, at 1, and anything else is refused.
  More stops would need a higher format version, not another form.
- Every colour can have an opacity. Whether anything shows through a fill is asked in one place, `isSeeThrough`.
- No fill takes the gradient away. A `gradient` without a `fill`, as when two changes meet in a room, is kept and not drawn.
- The places are those before the shape turns (ADR-6J41HDEM), so the gradient turns along.

**Alternatives.** A fill that is a colour or an object: everything that takes a colour of a fill would have to ask which of the two it has.
An angle and a length, as in CSS: the board has a line with two ends that people drag, and a line off the middle has no angle that says where it is.
A property for each part, so that two people can change the angle and the second colour at the same time: the parts mean something only together, and
half of one person's gradient with half of another's is what neither made. Places in canvas units: each resize would have to
move them.

**Consequences.** In a room the last change of a gradient counts as a whole, while its first colour is a change of its own. Resizing a shape out of
proportion changes the angle of a slanted gradient, as its ends stay at their shares; the inspector shows the angle as it is then. A program that
knows only `fill` draws the shape in its first colour.
