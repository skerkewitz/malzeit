# ADR-6J5DMN81: The highlighter has stops and limits of its own, and the object decides which widths it can have

**Context.** Marks (ADR-6J3XA533) had the widths of the pen: stops from 1 to 24 and at most 50. A line of text is 20, 30, 45, 80 or
120 high in the five text sizes, so nearly all stops were too thin to mark one, and nothing covered a line of the largest size (issue #491).

**Decision.**

- The width control has the stops 16, 20, 24, 30, 45, 60, 80 and 120 for the highlighter and for selected marks. The five heights
  of a line are among them. A new highlighter starts at 30, the height of a line in the usual size.
- A mark can be 0.5 to 200 wide. Pens, shapes and connectors keep 0.5 to 50 and their ten stops.
- `widthsFor` in `web/src/engine/style.ts` gives the range of an object. Picking a width, pasting a style and scaling all ask it, so
  each object stays within its own limits.
- Marks alone get the highlighter's stops. As soon as anything else is selected with them, the control has the ordinary stops and
  the limit of 50, since a width goes to everything selected.
- The file format does not change. It takes any width above 0, and a mark keeps the width it has.

**Alternatives.** One list of stops for all, from 1 to 120: about 16 stops on a short track, half of them of no use for either tool.
The higher limit for everything: a connector 200 wide has a head larger than most objects. A mark as high as the
text below it, without a choice: marks also lie on pictures and handwriting, where there is no line to measure.

**Consequences.** A width copied from a broad mark onto a line arrives as 50. Other text sizes than the five need a typed
width. If the five sizes change, the stops have to follow; `web/tests/style.test.ts` checks that they agree.
