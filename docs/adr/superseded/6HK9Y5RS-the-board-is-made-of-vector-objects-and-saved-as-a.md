# ADR-6HK9Y5RS: The board is made of vector objects and saved as a JSON file

**Context.** malzeit is for sketches that explain ideas: lines, shapes, arrows and text, not
paintings. The owner wants to save a board and keep editing it next time; a PNG cannot do
that, because everything in it is pixels. About 95% of the drawing is done with a mouse.

**Decision.** Everything on the board is a vector object: freehand strokes as lists of points,
shapes, arrows, text, sticky notes, and Mermaid blocks with their source text. A board is
saved as a JSON file with the extension `.malzeit` that holds all objects and a format
version. Image exports (PNG, SVG) are rendered from the objects.

**Alternatives.** Painting in pixels, as in Paint: nothing could be edited afterwards. The
draw.io XML format: the owner only asked for a file to reopen, not for draw.io compatibility.

**Consequences.** Objects can be selected, moved, recoloured and deleted after drawing, and
shape recognition can turn rough strokes into clean shapes. The eraser removes whole objects
instead of pixels. When the format changes, its version goes up and older files have to stay
readable.
