# ADR-6J0Y5C5V: A text has a width only when it is given one, and its height always follows from its lines

**Context.** A text is as wide as its longest line, so a caption of a sentence needs its line breaks typed by hand
(issue #327). Notes and shapes wrap, but they hold a width and a height. Most texts are labels of a word or two that
nobody wants to give a width, and the texts of every older board have none.

**Decision.** A text has the optional property `w`. Without it the text is as before. With it the lines wrap there, by
the same layout as in notes and shapes, and the box of the text is `w` wide, also when its lines are shorter. There is no
`h`: the height is that of the lines on the machine that shows them. Dragging a side sets `w`, a corner scales `w` and
`size` together, and a double-click on a side takes `w` away.

A text with a width has a box in which code can be too long, so texts take `cutCode` as well. It has no effect without
a width.

The lines of a text also break after the hyphen of a word and around a dash, because the browser's field for writing
does, and a caption must not wrap differently once it is closed. Notes and shapes keep breaking only at spaces, or the
lines of existing boards would move.

Copy style takes the width from a text that has one to others that have one, as it does with the corners of rectangles.

Both properties are new, so the file format becomes 19, the version of malzeit 0.13.0.

**Alternatives.** A width for every text, set to its longest line when it is written: a label would wrap as soon as a word
is added. A fixed height beside the width: it needs a rule for text that does not fit, which shapes have already. A switch
between "as wide as the text" and "fixed" beside the number: a second property that can contradict the first. The words
"wrap at n characters": the letters are not equally wide.

**Consequences.** Two machines whose fonts differ show the same width with other line breaks, and so another height;
texts in malzeit's own fonts look the same everywhere. Alignment (issue #278) can align in the box where there is a
width. malzeit 0.12.0 and older refuse the files of 0.13.0. Other additions of 0.13.0 go into format 19 as well.
