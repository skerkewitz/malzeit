# ADR-6HV0BV6Y: Each type of object is described once, in a file of its own

**Context.** A board has seven types of objects, and frames (#80) are to come. What sets a type apart
was spread over the engine: its check in `format.ts`, its box and outline in `transform.ts`, its hit
test in `hit.ts`, its drawing once in `render.ts` for the canvas and once more in `export.ts` for SVG,
and small lists of types elsewhere. A new type meant finding all of these places, and a change of
how something looks had to be made twice (#46).

**Decision.** `web/src/engine/objects/` has one file per type. It holds an `ObjectDefinition`: the
check of what comes from outside, the box, the outline, the distance to a point, moving and scaling,
the drawing, and a few traits, such as whether connector ends stick to it or whether it keeps its
proportions. The rest of the engine asks `definitionOf(object)`.

A type draws to a `Painter` (`painter.ts`), which knows paths, text, a sheet of paper, a diagram and a
picture. The canvas (`render.ts`) and the SVG export (`export.ts`) each have one, so a type says once
how it looks. A path is a list of steps (`path.ts`) that both use, as do the outlines of shapes.

What only one type can do stays with the tool or the panel that does it, such as the handles of a
connector or the fill of a shape.

**Alternatives.** Classes with methods on the objects: the objects are plain JSON in files, in rooms
and in the history, and would have to be turned into instances and back. A canvas that writes SVG,
passed to the drawing code: rectangles would become paths that other programs cannot edit as
rectangles, and text would lose its groups.

**Consequences.** A new type is one file, its line in `objects/index.ts` and its interface in
`types.ts`; the type checker names what is missing. Something the painter does not know yet has to be
added to both painters. Boards, files and exported pictures stay as they were.
