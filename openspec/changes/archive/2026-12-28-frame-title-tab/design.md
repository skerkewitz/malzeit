# Design

## Context

See proposal.md. The place and the look were chosen from pictures of a prototype: outside in the frame's colour, outside in grey, inside the
corner in both, and a folder tab that is open to its frame.

## Goals / Non-Goals

**Goals:** a title that visibly belongs to its frame, and one that can be hidden.
**Non-Goals:** collapsing, a colour setting for the tab, titles of inner frames.

## Decisions

**Outside, in the frame's colour** (ADR-6JE00JZ1). Inside the corner the tab lay under what the frame holds, and zoomed out it covered most of
small frames.

**One place for the tab.** `tabOf` in `objects/frame.ts` gives its box, colours and the cut name. Drawing, picking, the quick bar's place, the search, exports and the
name field all read it, so they cannot disagree.

**The colour.** The outline's when it is drawn and was changed from the thin edge, else the fill's, else grey. White counts as no fill colour: a white tab
would not stand out from a white frame above. Of a gradient it is the first colour, which is the frame's `fill`. A see-through colour is taken as it looks on white and
the tab is opaque, so that the name can be read whatever lies behind. A fill of None and an outline of None each leave the question to the next in the row.

**The name on it** is white on a dark colour, unless white has too little contrast there, as on a bright green; then it is black.

**`hideTitle`** is left out while the title shows, so older boards look as before apart from the tab. `untitledFrames` joins the inner frames and those with it,
and takes the place of `innerFrames` wherever the question was whether a title is drawn. An inner frame keeps the property, and it counts again outside.

**What a tab covers.** The tab is opaque, so for clicks, boxes, the eraser and ends of connectors it hides what is behind it as the frame does.

**The button** is an eye beside the name, as each grid has one. For an inner frame it is left out, as its title is never drawn.

## Risks / Trade-offs

- [Zoomed out, tabs cover part of the frames above] → Chosen with the pictures seen; a title can be hidden.
- [An object right above a frame covers the tab] → As it covered the name; frames lie below other objects.
- [A frame too narrow for one letter shows no tab] → As it showed no name; it is picked at its edge.
