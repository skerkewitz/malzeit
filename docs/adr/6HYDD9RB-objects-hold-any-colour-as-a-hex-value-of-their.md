# ADR-6HYDD9RB: Objects hold any colour as a hex value of their own, and the palette is only a choice

**Context.** Lines had six colours, fills six and notes six, and a file with any other line or note colour was
refused. A sketch that has to match a product or a company's colours could not be drawn (issue #264). The
board's own palette, which people could edit, is planned as a later step.

**Decision.** Every colour on a board is `#rrggbb` or `#rrggbbaa`, and each object holds its own. One function,
`colorIn`, checks all of them, whether they come from a file, the clipboard, the browser's storage, the room or
the controls, and nothing else is accepted. So no other text can get into an SVG or a style of the page. The
palette is a list in the controls that writes such values. It is not referred to by the objects. A layout grid
keeps its opacity as a number of its own, as before, and its colour is opaque.

A see-through line and its heads are drawn as one picture and then made see-through together, on the board and in
the images; a shape's fill has its own opacity. A note's text is white when its paper, on white, is darker than
half. Files are format version 17, which malzeit before 0.11.0 refuses with its message about a newer version.

**Alternatives.** Objects that refer to an entry of a palette: changing the palette would recolour everything
drawn, also on a colleague's screen, and a copied object would need the palette with it. An opacity property per
object: a shape needs two, for its outline and its fill. Names and `rgb()` in the file: several ways to write
one colour, which the check and every comparison would have to know. The hex field of the picker reads `rgb()`
and writes hex. Version 16 with new colours: an older version would refuse the board as damaged.

**Consequences.** The colour no longer tells a note from a line, so a change of style says which of the two it is
for (`color` or `noteColor`). A canvas needs a second one, as large as the part in view, for see-through lines.
Changing the palette, or adding one for each board, needs no new format for the objects. The loupe can write its
colour in the same way.
