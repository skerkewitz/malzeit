# ADR-6J5CE1SY: A converted flowchart keeps Mermaid's places, turns and colours and stands beside its diagram, selected and not grouped

**Supersedes.** ADR-6HYGENM0

**Context.** A Mermaid flowchart is converted into shapes and connectors (ADR-6HX9EB3K). Mermaid's parser says what
the boxes, arrows and texts are, but not where; its drawing has the places. It has to be settled what happens to the
diagram, how the result is held together, how arrows run, and what becomes of what malzeit has no counterpart for.

By the first record on this a shape got one colour for line and text, and a subgraph inside another became a frame
that only lay on the outer one. Since then a shape's text can have a colour of its own (ADR-6HZFWS02), and a frame can
be in a frame (ADR-6J0YKWCT).

**Decision.** The shapes are added beside the diagram as one change, and the diagram stays. They are selected and not
grouped, so that they move as one at first and each can be edited at once. When the user has gone on to something else
by the time they are ready, they are not selected (ADR-6J2T828A).

The model comes from `prepare`, the public function of Mermaid that also reads the settings before a diagram; places,
sizes and the course of the arrows are measured in the drawing. An arrow that bends becomes an elbow with its turns
where Mermaid had them.

A box takes the form and no meaning: a stadium becomes a rectangle with full corners, not a start. The line and the
text of a box each keep the colour they have in the drawing. A subgraph becomes a frame, one inside another a frame in
the outer one's frame. What differs or is missing is told in one message.

**Alternatives.** Replacing the diagram: the source would be gone, and a comparison with it. A group: every edit would
start with entering or removing it. Elbows with malzeit's own turns: they ran through boxes that Mermaid's arrows go
round. The parser as a direct dependency: one more package to keep in step, and the settings before a diagram would
have to be read a second time.

**Consequences.** The conversion knows the ids and classes of the drawing and the fields of the model;
`web/tests/flowchart.test.ts` and `web/e2e/flowchart.spec.ts` run against the bundled Mermaid and show when an update
changes them.
