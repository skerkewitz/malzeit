# ADR-6HYGAVFX: Shapes become a Mermaid flowchart beside them, and only what Mermaid can hold goes along

**Context.** A flowchart drawn on the board should be able to leave it as text (issue #211). Mermaid does its own
layout, has fewer shapes and heads than malzeit, and has no arrow that starts or ends on nothing. It reads many
signs inside a text as its own, and its parser keeps oddities of older versions: a line with "direction LR" in a
quoted text is taken for that statement.

**Decision.** The diagram appears beside the shapes, which stay. What Mermaid has goes along: boxes, arrows between
two of them, frames as subgraphs, texts, and colours where they differ from black on white. A shape or head it lacks
becomes the nearest one. A sticky note is a box only when a converted connector sticks to it. All else is left out,
and one notice counts it, also the texts at the two ends of a connector, for which Mermaid has no place. Every text is
written in quotes, with each sign that Mermaid would read as an entity. Ids are made from the texts each time. The
unit tests read every source with Mermaid's own parser.

**Alternatives.** The diagram in place of the shapes: the layout would be lost with one click. Texts at the ends joined
to the text in the middle: "1 has *" is no longer what was written, and nobody could tell the parts apart. Remembering
the ids of a flowchart that was converted into shapes: each shape would carry a hidden property that no control shows.
Quotes only where a text needs them: a shorter source, but one more rule to get wrong.

**Consequences.** Converting there and back changes ids, positions, line widths and routes. A document is written with
Mermaid's newer notation, `@{ shape: doc }`, which Mermaid before 11.3 does not read. A new kind of shape or head needs
its place in the tables of `web/src/engine/flowchartSource.ts`.
