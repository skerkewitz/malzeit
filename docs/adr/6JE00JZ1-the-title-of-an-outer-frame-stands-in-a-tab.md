# ADR-6JE00JZ1: The title of an outer frame stands in a tab outside it, in the frame's colour, and can be hidden

**Context.** The name of a frame was grey text above it, which did not show that it belongs to the frame or that the frame can be grabbed
there (issue #340). Some frames, such as the screen of a mockup, need no title. A title keeps its size on the screen at every
zoom, so when zoomed out it takes room beside small frames or in them. A frame can have any fill and outline (ADR-6J68EGTA). The title
of a frame in another one is not drawn (ADR-6J0YKWCT). Collapsing frames (issue #336) will need a place for a button.

**Decision.** The title stands in a tab, a small box on the outer side of the frame's upper edge, at the left. It is as wide as the name
needs and at most as wide as the frame, and there is none when not even one letter fits.

The tab takes the colour of the frame's outline once somebody changed that from the thin edge, else that of the fill, else it is grey. White as a
fill counts as none, since every new frame is white. Of a gradient it is the first colour. A see-through colour is mixed with white: the tab is always
opaque, so that the name can be read whatever lies behind it. The name is white on a dark colour and black on the others. There is no setting for the colour.

Whoever wants no title hides it with a button beside the name in the inspector. The frame then has `hideTitle`, which is left out
otherwise, and it is so for everybody in the room and in exported pictures. Such a frame is treated as an inner one: it is picked at its edge and
renamed in the inspector.

The tab belongs to the frame: a press on it picks the frame, and what it covers lies behind the frame.

**Alternatives.** The tab inside the upper left corner: it leaves alone what is above the frame, but what the frame holds lies over it, and zoomed out
it collides with that in most frames and sticks out of low ones. A tab that is always grey: calmer, but on a coloured frame it looks like
a part stuck on. A tab with the frame's fill that is open to it like a folder's: it cannot join a wide or a dashed outline, and a white tab does
not stand out from another white frame. Hiding titles for oneself only: people in a call would talk about names that others do not see.

**Consequences.** The file format goes to version 22, that of malzeit 0.17.0. Zoomed out, the tabs cover part of the frames above them, more visibly than
text did. An object right above a frame covers its tab, since frames lie below other objects. The tab has room for a button.
