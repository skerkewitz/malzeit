# ADR-6J37SARZ: Signs written by name are looked up in Mermaid's own table, and a renamed node keeps what was not touched

**Context.** Mermaid draws `#copy;` as © from a table of names of its own. malzeit had two short lists beside it, so a
converted flowchart and an opened name showed `&copy;` (issue #380). A changed name was also written anew as a whole
(ADR-6HXCGJQ8): a line break became a blank, and every entity a sign or a number.

**Decision.** `entities.ts` in the engine is the one place that reads signs, and it asks `entityAt` of `@mermaid-js/core`, the
function Mermaid's drawing uses. The package is in the build already; it is now named in `package.json`, in the version of
the other Mermaid packages. A renamed node keeps the pieces of its text that the user did not touch as the source has them: a
line break, an entity, a tag, an escaped sign, and the quotes around the text. What was touched is written as before.

**Alternatives.** The browser's own list, by letting it read `&copy;` as HTML: it knows some 2,000 names that Mermaid
draws as code, and it is a way for a label into the HTML parser. A list of our own: it differs from the drawing with the next
Mermaid. A field with several lines for names: it changes how names are typed, and Enter with it.

**Consequences.** Signs are right for the Mermaid malzeit is pinned to, and stay so when it is raised. `entityAt` is exported by
a package that documents it for Mermaid's own diagrams, so raising the version has to look at it; the tests fail if it goes.
A line break shows as a blank in the field, and a user who deletes that blank joins the lines. Stars and underscores that Mermaid
formats by its looser rule stay as written only as long as no other mark of the name is touched.
