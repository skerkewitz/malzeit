# ADR-6J5CE18T: Connectors carry three texts, each a property, with only the place of the middle one stored

**Supersedes.** ADR-6HXBF8E1

**Context.** Lines and arrows could not carry words, so people put loose text objects beside them, which stayed behind
when a box moved (issue #210). Data models want a text at each end as well, for "1" and "n". A connector's way is
worked out at each draw (ADR-6J5CE00R), so there is no stored place a text could simply be put at. The first record on
this left the boxes of checklists in these texts without ticks; now they are ticked (ADR-6J37YK5G).

**Decision.** A connector has a text on its line and one at each end, in three properties: `text`, `startText` and
`endText`. The room keeps the last value of each property (ADR-6HM0645P), so two people who write at different places
of one arrow both keep their text, and the question about a text someone else changed is asked for each text by
itself. One text size, the Markdown switch and the connector's colour apply to all three. New connectors have small
text and share the Markdown setting of shapes and texts (ADR-6HWXVPPZ).

Only one place is stored: `textAt`, how far along the line its text lies, as a share from 0 to 1, left out in the
middle. It is set by dragging the text along the line. Everything else about the places is derived with the way: the
text on the line moves off its share where the line would otherwise vanish at an end, and the texts at the ends look
for room beside the line, clear of the head and of the object the end sticks to. A text at an end belongs to that end.
It stays there when the end is stuck elsewhere, and swaps sides when recognition turns a line round.

The line has a real gap around its text: it is drawn in two parts. Where a connector is too short for a gap, the line
is whole and the text stands beside it.

A double-click on a text opens it. On the line it opens an end's text within 48 screen pixels of that end, at most a
quarter of the line, and the text on the line elsewhere. Enter opens the text on the line, and the More menu names all
three.

Links in the texts open and boxes are ticked on Ctrl+click, as in shapes.

**Alternatives.** One text on the line only: less to build and to explain, but multiplicities would again be loose
texts. A list of labels, each with its place: any number of texts, but the list is one property, and two people
writing at two ends would overwrite each other. A text object stuck to the connector: no new properties, but two
objects to select, copy and delete as one. A patch in the board's colour behind the text: no gap to compute, but it
covers what lies behind the arrow and shows in transparent exports. The text always beside the line: never cuts it,
but with several arrows close together it is unclear which one a text belongs to. The distance from the start in place
of a share: the text would leave the middle whenever a box moves. Texts at the ends that can be dragged: one more
place to store and to keep clear of a moving box.

**Consequences.** A connector's bounds hold its texts, so exports and selection frames grow with them. Because the
places are derived, a text may jump to the other side of the line when a box moves close.
