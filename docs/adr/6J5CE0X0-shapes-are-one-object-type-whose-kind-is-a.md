# ADR-6J5CE0X0: Shapes are one object type whose kind is a property, and everything else about them is optional

**Supersedes.** ADR-6HPC35GD

**Context.** Rectangles and ellipses were once objects of types of their own, with an outline only. Then came more
forms, fills, dashed outlines and text inside shapes, and a drawn shape has to switch to another kind. An object's
`type` never changes once it exists: patches leave `id` and `type` alone in the browser and on the server, so that
changes from several people merge property by property (ADR-6HM0645P).

The first record on this also had boards written in the oldest file format that holds them, and counted the rounded
box as a kind. Both have changed: a board is always written in the newest format (ADR-6HRH9KN6), and a rounded box is
a rectangle with a corner radius (ADR-6HVT8MTV).

**Decision.** Every shape is an object of type `shape` with a property `shape` for its kind. Changing the kind is a
change of that property. A new form becomes a kind, unless it is an existing kind with other values, as the rounded
box, the square and the circle are; those are entries of the shape chooser only.

Everything else, such as fill, outline, text, text size and fit, is an optional property of its own that is left out
at its default. A property that only some kinds draw, as the radius or the corners of a polygon, is kept and not drawn
when two changes that meet in a room leave it on another kind.

Old `rect` and `ellipse` objects are read as shapes of that kind, from files, the clipboard and rooms.

**Alternatives.** One type per kind, with a change of kind made as removing the old object and adding a new one: that
loses the ends stuck to it and lets another person's undo bring the old object back. Letting patches change `type`:
that changes a rule the server and every reader rely on.

**Consequences.** Two people who change the kind, the fill and the text of one shape at once all keep their change.
Each kind's outline is described once and used for drawing, hit testing, connectors and export; the coding agent's
tool has it a second time (ADR-6J145SFH). A new kind or property raises the format version, so older versions of
malzeit refuse the board instead of dropping it.
