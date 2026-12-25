# ADR-6J5CE0D7: Formatted text is read into blocks by a Markdown reader written here, and laid out in lines of runs with panels behind them

**Supersedes.** ADR-6HVXRQRS, ADR-6HZYVT2K

**Context.** Sticky notes got Markdown first (issue #82), then shapes, texts and connectors. The canvas draws text
itself, and a line used to be one string in one font; wrapping, shrinking to fit, drawing and the SVG export all
relied on that. The reader for the Markdown must be bundled or written here, because malzeit loads nothing from
outside (ADR-6J5CE00M).

At first every typed line became one block. Code blocks (issue #185) ended that: a block takes all lines between its
two fences, nothing in them is Markdown, and one background lies behind all of them. Tables (issue #183) span lines as
well.

**Decision.** Formatted text has a parsed form and a layout, both in the engine (`web/src/engine/richText.ts`).

The parsed form is a list of blocks. A paragraph, a heading of level 1 to 6 and a list item with its depth and marker
are one typed line each, because a note keeps its line breaks as typed. A code block and a table span several. The
reader finds those first and reads only the lines outside them one by one; the keys that help while writing ask the
same functions, so they agree with the board about where code is. Every block keeps the number of its first typed
line, by which a ticked box is found.

A block that is read holds spans, pieces of text with flags for bold, italic, strikethrough and code, and a link. A
code block holds its language and its lines instead, with tabs turned into spaces.

The layout wraps the spans into lines. A line holds runs, each in one font, with its place and width, and has its own
top, height and font size, so a heading's lines are taller. Besides the lines the layout has panels, boxes drawn
behind them, as for the background of code, and rules, the thin lines of a table's grid. All that works on lines, such
as shrinking to fit, growing shapes, links and the exports, needs no case for code. Drawing goes through the painter,
on the canvas and as SVG `text` elements. Bullets, checkboxes and strikethrough lines are dots and paths, so no glyph
has to be in the font.

The Markdown reader is written here (`web/src/engine/markdown.ts`) and reads less than CommonMark. A mark without its
partner, marks inside code and an underscore inside a word stay as typed. Fences follow CommonMark: three or more
backticks, closed by at least as many, open to the end of the text when nothing closes them. Two things differ: an
opening fence may be indented by any amount, since there is no code by indentation here, and fences of tildes are not
read.

A text without any formatting keeps the plain layout (ADR-6HWXVPPZ).

**Alternatives.** A Markdown library such as markdown-it or marked: it reads all of CommonMark, but it adds a
dependency and a licence to the release, and it produces HTML or tokens that would need converting into blocks and
spans anyway. Drawing the formatted text as HTML over the canvas: the browser would wrap and style it, but the canvas,
the PNG export and the SVG export draw the board from one description (ADR-6HKC2RSF), and HTML would split that. One
block per line, with the lines between fences marked as code: each line would have to look at its neighbours to draw
one background, and a table or the colours of code would have to collect the lines again. A layout and drawing for
each block: more freedom for tables, but the search for the size that fits, the hit test for links and boxes and both
painters would have to go through blocks as well as lines.

**Consequences.** There are no block quotes and no pictures in a text, and lines are not joined into paragraphs.
Emphasis nested more than four deep inside an unclosed mark counts as typed, which keeps long lines of stray marks
fast to read. A new kind of block that spans lines has to be found before the lines are read.
