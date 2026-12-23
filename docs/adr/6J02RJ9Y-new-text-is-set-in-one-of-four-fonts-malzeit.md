# ADR-6J02RJ9Y: New text is set in one of four fonts malzeit brings along

**Context.** Text on the board was in the system's font, which is another one on every computer. A note
that fits on Linux breaks its lines elsewhere on Windows, a colleague in the same room sees other lines than
the person who wrote them, and there was no way to set a heading or a sketch apart (issue #301). Fonts from
a server on the internet are out (ADR-6HK9Y204), and the release stays a zip (ADR-6HK9Y1XX).

**Decision.** malzeit brings four fonts along, all under the SIL Open Font License 1.1: Inter as "Sans",
Source Serif 4 as "Serif", JetBrains Mono as "Mono" and Shantell Sans as "Handwritten". Each has the
weights 400 to 700, real italics, and Latin, Greek, Cyrillic and common signs; the handwritten one has no
Greek and takes it from Inter, as every font does with what it lacks.

Notes, shapes, connectors and texts have the optional property `font`: `sans`, `serif`, `mono` or `hand`.
What is new gets `sans`, or the font picked last, also when it comes from a paste, a conversion or a coding
agent. An object without the property stays in the system's font, so the lines of older boards do not
change. Code in an object with a font is set in JetBrains Mono, and in one without in the system's
monospaced font, by the same rule. The property is part of format 18.

All files are loaded when the page starts, before the board is laid out, and never by the browser on its
own, as a text that is measured before its font is there gets the wrong lines. If they take longer than
three seconds the board shows without them and is measured again when they come. Until then a shape that
grows with its text keeps its height, and grows afterwards.

The fonts are cut by `dev/cut_fonts.py` from the files of Google Fonts at a fixed commit, checked by their
hashes. The results are committed, and building malzeit does not need the script. It gives all four the
same ascent and descent, so a line sits at the same height in each, and leaves out ligatures, so that a
typed "->" stays two characters. Each face is two files, one with Latin and the common signs and one with
the rest, and an exported SVG carries only the files its text is set in.

**Alternatives.** The system's fonts by family, such as `serif`: nothing to ship, but the lines still
differ between computers. Fonts from npm packages: their files leave out signs like "→" and "✓", and bring a
file per weight and script. A subset for each SVG, with only the characters used: smaller files, but it
takes a library in the browser. Moving older boards to Inter: one font everywhere, at the price of
changing how boards look that people have already shared.

**Consequences.** The release zip grows by about 0.75 MB, and the first visit loads as much more; the
browser keeps the files after that. An SVG with text grows by 20 to 110 kB for each file it carries.
Diagrams, the names of frames and malzeit's controls stay in the system's font; Mermaid moves to Inter in
an issue of its own. Signs that no font has, such as emoji and Chinese, still come from the system, and
can still break lines elsewhere.
