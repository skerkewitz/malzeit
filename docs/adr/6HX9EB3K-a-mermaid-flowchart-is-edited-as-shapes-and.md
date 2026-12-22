# ADR-6HX9EB3K: A Mermaid flowchart is edited as shapes and connectors and converted both ways, without an editor of its own

**Context.** The mind map got a UI editor over Mermaid's drawing (ADR-6HX1JT4X), and the flowchart
was to be next. But a flowchart is boxes and arrows, and malzeit already has an editor for those:
shapes with text, and connectors that stick to them. A second one for Mermaid would offer the same
actions and still not let anybody move a box, because Mermaid does the layout.

**Decision.** Mermaid flowcharts get no UI editor. A flowchart can be converted into shapes and
connectors, placed as Mermaid laid it out, and is then edited like everything else on the board.
Shapes and connectors can be converted into a Mermaid flowchart, wherever they came from. Both are
conversions the user asks for: afterwards nothing ties the shapes to the source. A Mermaid diagram
on the board, a converted one included, is changed through its source. Mind maps keep their editor.

**Alternatives.** A UI editor for flowcharts as for mind maps: a second system for boxes and
arrows, without free positions. A diagram that is both, shapes and source kept in step: Mermaid has
no place for positions, and every edit on one side would have to be merged into the other. Only the
code editor: enough for small flowcharts, and it stays, but it does not help who wants to arrange.

**Consequences.** What a Mermaid flowchart can express becomes the measure of what shapes and
connectors should be able to do: text on connectors, more shapes, ends that stick to frames, a
cross as head. Whatever has no counterpart is replaced by the nearest thing or left out, and the
user is told. Converting back loses positions, sizes and routes, since Mermaid lays the flowchart
out anew. The conversion reads the drawing, the parser's result and the ids of the pinned Mermaid
version, so its tests are part of checking a Mermaid update.
