# ADR-6J5CE0DS: The board is made of objects that stay editable, vector ones except for images, and saved as a JSON file

**Supersedes.** ADR-6HK9Y5RS

**Context.** malzeit is for sketches that explain ideas: lines, shapes, arrows and text, not paintings. The owner
wants to save a board and keep editing it next time; a PNG cannot do that, because everything in it is pixels. Most of
the drawing is done with a mouse. When this was first decided, everything on the board was to be a vector object. Then
people wanted to paste screenshots and draw on them, which needs pixels on the board.

**Decision.** Everything on the board is an object that can be selected, moved and changed after it was drawn. Objects
are described by their geometry and attributes: freehand strokes, shapes, connectors, text, sticky notes, frames, and
Mermaid diagrams with their source text. An image is the one object that shows pixels, and even it is an object with a
place and a size, whose picture is stored apart (ADR-6J5CE0H3).

A board is saved as a JSON file with the extension `.malzeit` that holds all objects and a format version. When the
format changes, its version goes up, and files of every older version stay readable. Which version is written is a
decision of its own (ADR-6HRH9KN6).

Exported pictures (PNG, SVG) are made from the objects.

**Alternatives.** Painting in pixels, as in Paint: nothing could be edited afterwards. The draw.io XML format: the
owner only asked for a file to reopen, not for draw.io compatibility.

**Consequences.** Shape recognition can turn rough strokes into clean shapes. The eraser removes whole objects instead
of pixels, and nothing draws into the pixels of an image. The list of objects also holds a few entries that belong to
the board and are no objects, such as its grid (ADR-6HTW09ZS) and its palette (ADR-6HYKMZSK); code that reads the list
tells them apart. Reading old versions stays in the code for good.
