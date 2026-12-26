# Design

## Context

See proposal.md. A shape holds `fill`, `gradient`, `outline`, `color` and `width`; a missing `fill` means none, and None as the outline
counts only while something else is seen (ADR-6J3V3P0S). A frame held none of these. Its look was fixed in `objects/frame.ts`.

## Goals / Non-Goals

**Goals:** a frame that is styled as a rectangle is, with the same words in the file, the inspector and the agent's tool.
**Non-Goals:** corners, a shadow, clipping. Handles for a gradient on the board, since they would take drags inside the frame.

## Decisions

**The names and forms of a shape, with other defaults** (ADR-6J68EGTA). `fill`, `gradient`, `outline`, `color` and `width`. Without a
`fill` a frame is white, so no fill is the word `none`. Without a `width` it has the thin edge. Whatever sets a colour or a
line style also sets a width, 1 at first, which at 100% is as wide as the edge was. A frame that arrives with a colour or a line style and no
width gets 1 when it is read, so every browser and the tool agree.

**A frame is read as a rectangle.** `asRect` gives the shape a frame looks like, and `withLook` puts a changed one back. Drawing, the rule for
None, gradients, the popups and the copied style then use the functions shapes have, and corners or a shadow would come in at the same place.

**Thin is a kind in the popup of Outline.** It stands between None and Plain and takes colour, width and line style away. A width of
its own in Stroke would have to mean "no width" on a control that shows widths; a button would be the only one in these popups.

**Copied style.** The thin edge is a width of 0 in a copied style, which only frames take. So it goes from frame to frame and leaves shapes and connectors alone.

**Picking goes by the box, not by what is seen.** `uncovered` and `hiddenByFrames` stay as they are. A frame's fill can then be changed without
changing what a click does.

**Ends of connectors.** A frame gives its outline's width as a shape does. An end without a head joins a shape's outline in its middle; at
a frame it stops at the outer side, or a line that comes from inside at the inner one.

**New objects.** A pick for frames alone changes no style of new objects: new frames look as today, and the next shape is not meant.

## Risks / Trade-offs

- [What lies behind a frame without a fill is seen but cannot be clicked] → As decided for this change; it can be reached in the hierarchy.
- [A selection of frames and shapes takes a line colour with its frames] → As it does with rectangles; one undo step.
- [An older malzeit in the room would drop the properties] → Rooms and files name the version, 21.
