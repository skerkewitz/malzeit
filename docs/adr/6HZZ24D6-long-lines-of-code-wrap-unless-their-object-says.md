# ADR-6HZZ24D6: Long lines of code wrap, unless their object says that they are cut off

**Context.** Code in a note is often wider than the note (issue #185). Wrapped lines show all of it, but
a wrapped stack trace or table of values is hard to read, and in a small note it pushes the text down to
a tiny size. An editor cuts such lines off, and there one can scroll to the rest; a board and an exported
picture cannot scroll.

**Decision.** Long lines wrap, and go on a little further in than they start. Notes, shapes and
connectors have a switch for it in the inspector, Wrap or Cut off, saved as the optional property
`cutCode`, which is left out while they wrap. Cut off lines end at the right edge of the code's background,
in the exports as well, and count neither for the size of a text that shrinks nor for the height of a shape
that grows. The switch is for all code blocks of an object, and shows only while a selected object has one
that shows as code.

This is a new property, so the file format becomes 18, the version of malzeit 0.12.0. A file without the
property wraps.

A text object does not have the property: its lines break only where typed, and it is as wide as its
longest line. Copy style leaves it out, as it does the Markdown switch: both say how a text is read and
are no part of the look.

**Alternatives.** Always wrap: no property and no new format, but the lines of a stack trace cannot be
kept apart. Always cut off: what was pasted cannot be read by the others without opening the note. A word
after the opening fence, such as `nowrap`: it would travel in the text and need no format, but
nobody would find it. A property with the values `wrap` and `cut`: the same, but every other switch of an
object is an optional `true`.

**Consequences.** An SVG holds the whole line as text behind a clip path, so a cut off line can still be
copied from the file. malzeit 0.11.0 and older refuse the files of 0.12.0, as they do for every new format.
Other additions of 0.12.0 go into format 18 as well.
