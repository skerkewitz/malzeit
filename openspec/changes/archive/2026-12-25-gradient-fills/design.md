# Design

## The form in the file

`fill` stays a string and is the first colour. `gradient` holds the rest: `kind`, `from`, `to` and `stops`, the colours after the first
with their share of the way, for now a single one at 1 (ADR-6J4WBMCP). Everything that needs one colour of a fill goes on taking `fill`:
the quick bar's button, the conversion to Mermaid, a text whose colour is worked out from it. "Has a fill" stays `isFilled`, and
`isSeeThrough` beside it says whether any of the colours lets something through.

A gradient without a fill is kept and not drawn. It comes about when one person takes the fill away while another changes the gradient.

## Drawing

`fillOf` gives the painters a gradient in canvas units. The canvas fills a radial one with a unit circle under a stretched context; the SVG has a
definition in `userSpaceOnUse` with the same stretch, so both show the same. A shape turns as a whole, and its gradient with it.

## The handles

The line shows whenever a single shape with a gradient is selected. The alternative was to show it only after the Fill section was used, for a calmer
shape. But a line that comes and goes with something at the other side of the window is hard to find again, and pictures of a polygon, an arc and a
turned shape showed that they are not too busy once the handles are out of each other's way. What keeps it calm:

- A handle that would be closer than 15 px to one of a corner, a side, an arc's end, the rotation or a connect dot shows further along the line.
- A press goes to every other handle first.
- A shape under 24 px in one direction or 48 px in the other has none, so that it can still be taken and moved.

A drag of a radial centre moves the whole gradient and keeps its reach. The end of a drag goes to the edges and middles of the shape's own
box, not to other objects: a gradient lines up with its shape.

## A typed angle

An angle turns the line about its middle. Its length keeps its share of what covers the box in that direction, so the gradient from edge
to edge stays one from edge to edge.

## Speed

500 shapes in a window of 3840 x 2160 at 100%, drawn without a graphics card on a machine with other work, panned for three seconds, three rounds back to back:
22, 34 and 25 frames a second with plain fills, 15, 23 and 17 with linear gradients, 21, 28 and 15 with radial ones. A linear gradient costs about a third of the
frames there. That is a board of nothing but gradients, so nothing is cached for it.
