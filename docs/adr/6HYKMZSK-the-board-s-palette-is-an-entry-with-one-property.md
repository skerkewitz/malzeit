# ADR-6HYKMZSK: The board's palette is an entry with one property per colour

**Context.** Each board gets a palette that its people can change (issue #264): colours can be added, named and
taken out. It has to be in the file, be the same for everyone in a room and be covered by undo. Several people can
change it at the same moment. Objects hold their own colours (ADR-6HYDD9RB), so the palette is only what the
controls offer.

**Decision.** The palette is an entry in the board's list, as the grid is (ADR-6HTW09ZS):
`{"id": "palette", "type": "palette", "#7048e8": {"name": "Brand", "place": 1}, "#e03131": false}`. It holds only
what differs from malzeit's eighteen colours. Each colour is a property of its own under its `#rrggbb`: an object
with its name and its place among the added ones, `false` for one of malzeit's that was taken out, or an object with
only a name for one of malzeit's that has another. A board without the entry has malzeit's colours.

A room orders changes by property, so two people who add, name or take out different colours both keep their change;
for one colour the last change wins. Undo takes back the properties a person set. It never takes the entry itself off
the board, since a colleague may have added colours to it since; this now holds for the grid's entry as well.

A palette colour has no opacity: picking one keeps the opacity in use, as before.

**Alternatives.** The palette as one list in one property: easier to read in the file, but of two people adding a
colour at once one would lose theirs. One entry per colour: they would merge as well, but every colour would count
towards the room's limit of objects. All colours in the entry, malzeit's too: a board would keep today's colours if a
later malzeit had others, but every board would carry them, and the first change of a board would have to write all
eighteen, over a colleague's.

**Consequences.** The server needs no change. The file format stays version 17, which no release has written yet. If a
later malzeit changes its own colours, boards show the new ones, except those they took out or gave another name.
When several people add colours at once, a board can get a few more than the 48 the controls allow, and all are kept.
Code that takes the board's list from outside has to know both entries that are no objects (`isObject` in
`web/src/engine/grid.ts`).
