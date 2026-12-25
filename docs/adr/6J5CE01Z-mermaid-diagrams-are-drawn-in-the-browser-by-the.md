# ADR-6J5CE01Z: Mermaid diagrams are drawn in the browser by the bundled Mermaid, and only their source, box and look are saved

**Supersedes.** ADR-6HKVVHXA

**Context.** Mermaid diagrams are one of malzeit's three parts, next to drawing and sticky notes. Every library is
bundled and nothing is requested from another host (ADR-6J5CE00M), the canvas engine draws everything on a Canvas 2D
(ADR-6HKC2RSF), and boards are saved as JSON (ADR-6J5CE0DS). Diagram sources come from the user, from files and from
the clipboard, so they cannot be trusted to stay harmless. At first every diagram had the same look, black on white;
now each has one of several (ADR-6J002XBZ).

**Decision.** A diagram on the board is its Mermaid source, its box and its look; the drawing is never saved. The
browser draws it with the Mermaid library that the build bundles, pinned to an exact version and loaded the first time
a diagram is drawn, with each diagram type in a chunk of its own.

Mermaid runs with a strict security level and without image labels, so a source cannot run scripts, follow links or
load images. A source from anywhere is drawn under the same settings.

Its SVG becomes an image that the engine draws into the box like any other object. The SVG export nests that SVG, so
the labels stay text.

**Alternatives.** Rendering on the server: the server has only Python's standard library (ADR-6HK9Y1XX), and Mermaid
is JavaScript. Saving the drawing with the source: files would grow by the SVG and could hold markup the format check
cannot judge. Laying Mermaid's SVG over the canvas as page elements: hit testing, the order of objects, zoom and
export would need two renderers kept in step. A diagram language of malzeit's own: no colleague could paste what their
wiki already holds.

**Consequences.** The build grows by about 3 MB, but the first page load only by a few kilobytes. A Mermaid update can
change how existing boards look, so it is a change of its own, checked by the browser tests that draw several diagram
types. A source Mermaid cannot draw shows the last drawing, or a grey box with "Mermaid error" in a file opened fresh.
