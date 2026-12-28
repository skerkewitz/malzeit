# ADR-6JDYV798: The text of a shape can be aligned right, with lists and tables in the middle and code at the left

**Context.** The text of a shape is centred or aligned left (ADR-6HWXVPPZ). Numbers in a column, prices on a card and labels in
front of a field line up on the right (issue #523). A shape has a box of its own, so it is clear what "right" refers to. For a free text,
which stores its top left corner, it is not (issue #278).

**Decision.** `textAlign` of a shape takes `right` besides `left`. Centred stays the default and is left out. All else that ADR-6HWXVPPZ
says holds on.

With Markdown on, paragraphs and headings go to the right line by line. Lists, code blocks and tables lie where they do in centred text: a run of
list items and a table as a block in the middle, and code at the left of its background.

A line ends where the browser's field ends it, so that the words do not move when writing starts or ends: spaces typed at the end of a
line count, and those at which a line wraps do not.

**Alternatives.** Leaving out all spaces at the end of a line: it looks tidier, but the field cannot do it, and the words would jump. Lists as a block at the right edge: the block's right end is that of its longest item, so the other items would still
not line up at the right. Each item at the right by itself: the bullets would stand at a ragged edge. The value for free texts and notes in the
same step: a free text needs a decision first on what stays in place while its words change.

**Consequences.** The file format goes to version 22, that of malzeit 0.17.0, because older versions refuse the value. The agent's tool lays the text
out in the same way, and the shared cases in `testdata/texts/` say for aligned text where its lines start.
