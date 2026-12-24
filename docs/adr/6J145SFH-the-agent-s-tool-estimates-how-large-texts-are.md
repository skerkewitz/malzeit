# ADR-6J145SFH: The agent's tool estimates how large texts are from a table of character widths and warns only of what is beyond its error

**Context.** A coding agent in a room did not know how large a text is, and found text that did not fit, overlaps and
arrows through words only in pictures (issues #325 and #333). What a text measures follows from the fonts and from
the app's layout. The tool has neither, and it may use only Python's standard library (ADR-6HYG7N48).

**Decision.** The tool estimates by itself. `dev/measure_fonts.py` writes `agent/malzeit-room/widths.json` from the
bundled fonts (ADR-6J02RJ9Y): the width of each character in the four fonts, upright, bold, italic and both. The rules
of the layout are written a second time in Python, for text in lines, Markdown, the text areas of shapes and the ways
of connectors with their texts. `testdata/texts/` holds cases that the app's tests and the tool's both run, as
`testdata/objects/` does for the properties (ADR-6HYG7NTD). What the tool says of a size is marked as an estimate.

After a change the tool warns of what probably looks wrong, and leaves out whatever could be right if the text were 5%
narrower than estimated.

**Alternatives.** Asking an open tab, as for a picture (ADR-6HZYZN9P): exact, but there is no answer when nobody has the
room open, each change would wait for it, and browsers differ among themselves. A guess of 0.55 font sizes a
character, as the tool had it: far off for narrow and wide letters, and blind to Markdown and shapes. Kerning in the
table: it would make it many times as large, for about a percent.

**Consequences.** In a browser test the width of 120 texts was off by 1.8% on average and by 7.1% at most, for
capitals such as AVATAR. Up to 4% of that is Chromium on Linux, which sets letters on whole pixels. A text that wraps can come out a
line higher or lower. A change of the layout in the app has to be made in the tool as well; the shared cases fail until it is. A new
kind of shape is left out until the tool knows its outline and text area. After `dev/cut_fonts.py` the table has to be
written again.
