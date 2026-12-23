# ADR-6J02JGMT: A table's lines run across all its columns, and its text shrinks before a word breaks

**Context.** Tables in Markdown (issue #183) are blocks of several typed lines, as code blocks are
(ADR-6HZYVT2K). The layout of a text is a list of lines below each other. The drawing, the search for the size that
fits, the hit test for links and both exports go through that list and take it that no two lines lie beside
each other. A table has cells beside each other, and lines between them. Its columns also get narrow in a
note of 200 units, where the size at which the text just fits in height would leave "Export" broken into
"Expor" and "t".

**Decision.** A laid line of a table runs across all columns: it holds the runs of every cell at that height, each
at its place in its column. Where a cell wraps, the next line holds the rest of it. So the list stays as it
was, and links, clipping and exports need no case for tables. The layout gets one more list, `rules`: the lines of the grid as thin
boxes, drawn as one path, so that see-through lines are not darker where they cross.

Columns are as wide as their content. Without the room for that they shrink in proportion, but not
below their longest word, of which ten font sizes count at most. When even the longest words do not fit side
by side, the layout says that it is tight, and a text that shrinks to fit shrinks further until it no longer is. A text
whose size is fixed keeps it, and breaks the words.

What a table is, and what becomes of missing and extra cells, follows GitHub's Markdown. The reading and the
column widths are in `web/src/engine/markdownTable.ts`.

**Alternatives.** A layout of its own for each cell: closer to how tables are thought of, but everything that reads lines
would have to go through cells as well. Columns of equal width: simpler, but a column of numbers takes as much room as
one of sentences. Shrinking for the height only, as with other text: larger letters, but broken words in the
most common small tables.

**Consequences.** Text in a table can be smaller than the height alone asks for, and tiny in a small note with many
columns; a larger note helps. A block that sets text beside other text can be laid out the same way.
