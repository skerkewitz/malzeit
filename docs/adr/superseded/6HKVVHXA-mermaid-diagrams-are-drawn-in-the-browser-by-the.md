# ADR-6HKVVHXA: Mermaid diagrams are drawn in the browser by the bundled Mermaid from their source

**Context.** Mermaid diagrams are one of malzeit's three parts, next to drawing and sticky
notes. Every library is bundled and nothing is requested from another host at run time
(ADR-6HK9Y204), the canvas engine draws everything on a Canvas 2D (ADR-6HKC2RSF), and boards
are saved as JSON (ADR-6HK9Y5RS). Diagram sources come from the user, from files and from the
clipboard, so they cannot be trusted to stay harmless.

**Decision.** A diagram on the board is its Mermaid source and its box; the drawing is never
saved. The browser draws it with the Mermaid library (13.0.0, pinned exactly) that the build
bundles, loaded the first time a diagram is drawn, with each diagram type in a chunk of its
own. Mermaid runs with its strictest security level and without image labels, so a source
cannot run scripts, follow links or load images. Its SVG becomes an image that the engine
draws into the box like any other object, and the SVG export nests that SVG, so the labels
stay text. Diagrams use one look, black lines and text on white in the board's font.

**Alternatives.** Rendering on the server: the server has only Python's standard library
(ADR-6HK9Y1XX), and Mermaid is JavaScript. Saving the drawing with the source: files would
grow by the SVG and could hold markup the format check cannot judge. Laying Mermaid's SVG over
the canvas as page elements: hit testing, the order of objects, zoom and export would need two
renderers kept in step. A diagram language of malzeit's own: no colleague could paste what
their wiki already holds.

**Consequences.** The build grows by about 3 MB, but the first page load only by about 14 KB,
the inspector and the editor included. A Mermaid update can change how existing boards look, so it is a change of its own,
checked by the browser tests that draw several diagram types. A source Mermaid cannot draw
shows the last drawing, or a grey box with "Mermaid error" in a file opened fresh. Styling
diagrams one by one is left for later; it will be an attribute in the inspector
(ADR-6HKVVH0Q).
