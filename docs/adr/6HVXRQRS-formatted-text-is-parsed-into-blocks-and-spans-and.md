# ADR-6HVXRQRS: Formatted text is parsed into blocks and spans and laid out in lines of runs, with a Markdown reader written here

**Context.** Sticky notes get Markdown (issue #82): bold, italic, strikethrough, inline code,
headings, bullet and numbered lists, and checklists. The canvas draws text itself, and until
now a line was one string in one font. Wrapping, shrinking to fit, drawing and the SVG export
all relied on that. Three follow-ups build on the same text: clickable links in notes (#150),
shortcuts while writing (#151), and formatted text in shapes and text objects (#152). The
reader for the Markdown must be bundled or written here, because malzeit loads nothing from
outside at run time (ADR-6HK9Y204).

**Decision.** Formatted text has a parsed form and a layout, both in the engine
(`web/src/engine/richText.ts`). The parsed form is a list of blocks, one per typed line: a
paragraph, a heading of level 1 to 6, or a list item with its depth and its marker (bullet,
number as typed, or a checkbox ticked or not). Each block holds spans, and a span is a piece of
text with flags for bold, italic, strikethrough and code. Each block keeps the number of its
source line. The layout wraps the spans of each block into lines. A line holds runs, each in
one font, with its x position and width, and it has its own top, height and font size, so a
heading's lines are taller. List items are indented by depth and their wrapped lines hang under
the text. With "shrink" the layout searches for the largest body size that fits, as the plain
layout does. Drawing goes through the painter: text runs are one new painter method, drawn on
the canvas and written as SVG `text` elements with their own font weight, style and family.
Bullets, checkboxes, strikethrough lines and the background of code are dots and paths, which
both painters already draw, so no glyph has to be in the font. The measure function takes the
font style as an optional third argument.

The Markdown reader is written here (`web/src/engine/markdown.ts`) and reads only the marks
listed above. A mark without its partner stays as typed, marks inside inline code stay as
typed, and an underscore inside a word stays an underscore. Every typed line is its own block,
because a note keeps its line breaks as typed. The depth of a list item follows from its
indent compared with the items above it.

Plain notes, shapes and text objects keep the plain layout of `textLayout.ts` for now.

**Alternatives.** A Markdown library such as markdown-it (MIT) or marked: it reads all of
CommonMark, but it adds a dependency and a licence to the release zip, and it produces HTML
or tokens that would need converting into blocks and spans anyway. Moving every text onto the
new layout at once: one layout from the start, but a larger change that has to keep plain
notes and shapes looking exactly as before. That is left to #152. Drawing the formatted text
as HTML over the canvas: the browser would wrap and style it, but the canvas, the PNG export
and the SVG export draw the board from one description (ADR-6HKC2RSF), and HTML would split
that.

**Consequences.** Links (#150) become a span property and drawing them a run property. Ticking
a box by clicking it (#153) can find the source line through the block's line number. Shapes
and text objects can move onto the layout in #152 and drop the plain one. The reader reads less
than CommonMark: no block quotes, tables, pictures, code blocks or links yet, and lines are not
joined into paragraphs. Emphasis nested more than four deep inside an unclosed mark counts as
typed, which keeps long lines of stray marks fast to read.
