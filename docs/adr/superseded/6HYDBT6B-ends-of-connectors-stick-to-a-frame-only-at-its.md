# ADR-6HYDBT6B: Ends of connectors stick to a frame only at its edge and its name, and always lie on the edge

**Context.** In a Mermaid flowchart an arrow can end at a subgraph. When such a chart becomes shapes and
connectors (issue #96), the subgraph becomes a frame, and connectors could not stick to one (issue #214).
Every other object holds an end that is dropped anywhere inside it. The inside of a frame is board that holds
other things: arrows start and end there on nothing, and most of them do not mean the frame.

**Decision.** A frame catches an end within 6 screen pixels of its edge, on either side, and on its name. The
end then goes onto the edge, from the name straight down to it, and is stored as an ordinary binding, by
fractions of the frame's box. The middles of the four sides are connection points; the centre is none. What
lies at the edge of a frame goes before the frame, as frames lie below everything else. A connector comes to
the edge from inside or from outside, by where its other end is, and is never cut at the far side of the
frame. With Shift the end moves along its line onto the edge, and does not stick when the line runs beside
it; with Ctrl the name does not catch.

**Alternatives.** The whole frame as target, with a key for ends on nothing: every loose arrow drawn in a frame
would need the key. Ends that stay where they were dropped, up to 6 pixels off the edge, as at other objects:
those are cut at the outline, which works only from one side, and at a frame some arrows would stop short of the
edge and others would run over it. An end that stays on the name: the name keeps its size on the screen, so the
end would come off it when zooming.

**Consequences.** Files and rooms hold ends at frames from format version 17 on, together with the cross as a
head; an older malzeit refuses them, as it would take a cross for a damaged file and let go of the ends. A loose
end within 6 pixels of a frame's edge now sticks. An end inside a frame that is meant for the frame has to be
taken to its edge.
