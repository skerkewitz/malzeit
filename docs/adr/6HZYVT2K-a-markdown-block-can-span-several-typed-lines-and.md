# ADR-6HZYVT2K: A Markdown block can span several typed lines, and a layout has panels behind its lines

**Context.** Formatted text was read line by line: every typed line became one block, and the layout
held lines of runs and nothing else (ADR-6HVXRQRS). A code block (issue #185) takes all lines
between its two fences, nothing in them is Markdown, and one background lies behind all of
them. Two more features follow: colours for code (#299), which need the language and the code as a
whole, and tables (#183), which also span lines and draw something behind or between them.

**Decision.** A block may span several typed lines. The reader first finds the code blocks in the
lines of the text (`fencedIn` in `web/src/engine/markdown.ts`) and reads only the lines outside them one by
one. The keys that help while writing ask the same function, so they agree with the board about
where code is. The parsed code block holds its language and its lines, not spans, with tabs turned
into spaces. `line` is still the first typed line of every block, so ticking a box finds its line as
before.

The layout of a text (`RichLayout`) gets a list of panels besides its lines: boxes drawn behind them.
A code block becomes ordinary laid lines in the monospaced font and one panel. A panel is as wide as
the area, or as the widest line where lines never wrap. All else that works on lines, such as
shrinking to fit, growing shapes, links and the exports, needs no case for code.

Fences follow CommonMark: three or more backticks, closed by at least as many, open to the end of the
text when nothing closes them. Two things differ. An opening fence may be indented by any amount,
since there is no code by indentation here that it could be mistaken for, and fences of tildes are not
read.

**Alternatives.** Keep one block per line and mark the lines between fences as code: a smaller change,
but each line would have to look at its neighbours to draw one background, and a table or a tokenizer
would have to collect the lines again. Give each block its own layout and drawing: more freedom for
tables, but the search for the size that fits, the hit test for links and boxes and both painters
would then have to go through blocks as well as lines.

**Consequences.** This amends ADR-6HVXRQRS: the rest of it stays. A table can be found before the
lines are read, as code blocks are, and draw its header on a panel; the lines of its grid will need
something of their own in the layout. Colours can be given to the runs of a code block where the layout
makes them from its lines. A Markdown text from an older board that holds fences now shows a code
block where it showed the backticks.
