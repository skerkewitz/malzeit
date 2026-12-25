# ADR-6J5CE1D6: Long lines of code wrap, unless their object says that they are cut off

**Supersedes.** ADR-6HZZ24D6

**Context.** Code in a note is often wider than the note (issue #185). Wrapped lines show all of it, but a wrapped
stack trace or table of values is hard to read, and in a small note it pushes the text down to a tiny size. An editor
cuts such lines off, and there one can scroll to the rest; a board and an exported picture cannot scroll. The first
record on this left text objects out, because their lines broke only where typed. Since then a text can have a width
(ADR-6J0Y5C5V).

**Decision.** Long lines wrap, and go on a little further in than they start. Every object that holds text has a
switch for it in the inspector, Wrap or Cut off, saved as the optional property `cutCode`, which is left out while
they wrap. In a text object it has an effect only while the text has a width, since without one the text is as wide as
its longest line.

Cut off lines end at the right edge of the code's background, in the exports as well, and count neither for the size
of a text that shrinks nor for the height of an object that grows. The switch is for all code blocks of an object, and
shows only while a selected object has one it can change something for.

Copy style leaves the property out, as it does the Markdown switch: both say how a text is read and are no part of the
look (ADR-6J5CE1DV).

**Alternatives.** Always wrap: the lines of a stack trace cannot be kept apart. Always cut off: what was pasted cannot
be read by the others without opening the note. A word after the opening fence, such as `nowrap`: it would travel in
the text and need no property, but nobody would find it. A property with the values `wrap` and `cut`: the same, but
every other switch of an object is an optional `true`.

**Consequences.** An SVG holds the whole line as text behind a clip path, so a cut off line can still be copied from
the file.
