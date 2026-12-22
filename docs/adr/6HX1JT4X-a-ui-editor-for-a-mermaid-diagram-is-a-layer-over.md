# ADR-6HX1JT4X: A UI editor for a Mermaid diagram is a layer over its drawing that edits the source

**Context.** Text is the quickest way to change most diagram types, but not a mind map: there one
wants to select a node and add a sub-node. Some types therefore get a UI editor, the mind map
first and the flowchart later. A diagram is its Mermaid source, and Mermaid draws it to an image
on the canvas (ADR-6HKVVHXA). Mermaid's drawing names every node by the id its parser gives the
same node, together with the node's place in the source.

**Decision.** A UI editor lays areas over the nodes of Mermaid's drawing and turns each action
into a small edit of the source, which changes only the lines it is about. Mermaid then draws the
new source, and the board shows source, size and place together once the drawing is there. The
editor reads where the nodes are from the drawing and keeps no positions and no model of the
diagram of its own. Where Mermaid puts things stays Mermaid's decision. The areas are page
elements that exist only while the editor is open; the drawing itself stays an object of the
canvas.

**Alternatives.** Drawing the diagram ourselves while it is edited, or always: a second renderer
to keep in step with Mermaid's, for the board and both exports. Showing Mermaid's SVG on the page
in place of the image: rejected in ADR-6HKVVHXA, and nothing here needs it. Saving a model of the
diagram beside its source: two truths, and a source pasted from a wiki would have only one of
them. A layout of our own, with nodes that can be placed freely: possible through Mermaid's
layout loaders, left for later since the automatic layout is good enough for now.

**Consequences.** Whatever Mermaid can draw, an editor can work on, a source written by hand
included. Nodes move when Mermaid lays the map out anew, such as a main branch that changes sides;
the editor only keeps the root in place. The editors depend on the ids, the parser and the theme
variables of the pinned Mermaid version, so the browser tests of the editor are part of checking a
Mermaid update. The parser is a dependency of its own and is loaded with the editor, not with the
page.
