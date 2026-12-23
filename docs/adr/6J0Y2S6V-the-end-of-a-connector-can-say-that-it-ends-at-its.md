# ADR-6J0Y2S6V: The end of a connector can say that it ends at its place inside an object, and Ctrl sets it

**Context.** An end that sticks to an object is drawn only up to the object's outline. Between boxes that is right. An arrow
to one button in a screenshot never reaches the button (issue #338), and a loose arrow that does stays behind when the
picture is moved. The end already keeps its place as shares of the object's box; only where the line stops was fixed.

**Decision.** The binding of an end, `start` or `end`, has an optional `exact`. With it the line and its head end at the
place the end sticks to; without it at the outline, so existing connectors look as before. Ctrl (Command on macOS) sets it
when an end is dropped, wherever the end sticks. Ctrl already meant "snap to nothing", and the outline was the last thing
such an end was still taken to. The inspector switches it for each stuck end. At a frame it has no effect, as ends there lie on the edge
(ADR-6HYDBT6B). It is a new property, so the file format becomes 19, the version of malzeit 0.13.0.

**Alternatives.** Pictures without a key: pointing into them is common, but an arrow between two screenshots should stop at their
edges, and the same drop would mean two things. Another key: Ctrl would then still place an end freely and draw it somewhere
else. A property of the connector for each end, such as `endExact`: it would have to be removed whenever the end comes
loose, and in a room two people could change the end and its property apart from each other. In the binding they are one value.

**Consequences.** An end moved without Ctrl stops at the outline again. A connector that was placed with Ctrl near an outline
before keeps stopping there; a new one ends exactly where it is dropped. malzeit 0.12.0 and older refuse the files, as they do for every new format.
