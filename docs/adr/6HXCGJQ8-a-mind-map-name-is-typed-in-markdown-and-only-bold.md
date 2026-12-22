# ADR-6HXCGJQ8: A mind map name is typed in Markdown, and only bold, italic and code format it

**Context.** The mind map editor wrote every sign that means something to Mermaid as an entity, so
`**d**` showed its stars. Mermaid 13.0.0 reads Markdown in every name of a mind map. It draws bold,
italic and code, turns a dash or a star at the start into a bullet, shows strike-through and headings
as typed, and takes `[text](address)` for an error. It also formats inside a word: the 3 of `2*3*4`
comes out italic. Names saved so far hold `#42;` for a star and show it.

**Decision.** Bold, italic and code typed as a name format it, and the source keeps their marks as
typed. A mark counts only at the edge of a word, for stars as for underscores. Every other sign shows
as typed and is written as an entity where Mermaid would read it. A backslash before a star, an
underscore or a backtick keeps it plain, as in notes. A name opens with its marks, and with a
backslash before a plain sign that would format without one; an old name that shows `**d**` opens as
`\*\*d\*\*`.

**Alternatives.** Only bold and italic: no exception for code that cannot be written, but a note would
format what a mind map does not. No way to type a plain star: an old name with stars would look like a
bold one in the field, and turn bold with the first letter changed. Leaving all marks to Mermaid:
`2*3*4` and `- dash` would change. Marks inside a word, as notes allow: `2*3*4` again.

**Consequences.** `a**b**c` is formatted in a note and not in a mind map name; written so in the source
editor it is drawn bold, and turns plain when the name is changed in the mind map editor. Code with
brackets, quotes, `<` or `>` in it shows its backticks, because Mermaid needs entities for these signs
and reads none inside code. Which marks are drawn depends on the pinned Mermaid version, as the rest
of the editor does (ADR-6HX1JT4X).
