# ADR-6HTW09ZS: A board has one grid for everybody

**Context.** Things that are moved, resized or drawn snap to the objects around them and, when it is
on, to a grid (#79). The grid can be off or on, with small or large squares, and that can belong to
the board or to the person looking. In a room several people place things on one board. Frames (#80)
are to come, and different parts of a board may then want different grids.

**Decision.** The grid belongs to the board. There is one, on or off and with one size, for everybody:
who changes it changes it for the whole room. It is saved in the file and kept in the browser with
the board, and a change of it can be undone. A frame can later have a grid of its own, again one for
everybody. Whether things snap to objects stays a setting of each browser, as it changes only how the
own pointer behaves.

The grid is an entry in the board's list of objects, `{"id": "grid", "type": "grid", "on": true,
"step": 20}`, that no tool ever sees as an object. A board without the entry has the grid off, at 20
units. Exported images leave the grid out.

**Alternatives.** On and off as a setting of each browser: nobody would switch it on for others, but
one person's rows would be off another's grid. A field beside the objects in files, and a message of
its own in rooms: plainer to read in the file, but the server, the history and the rule that the last
change wins would each need a second way for one value. As an entry it uses the one they have.

**Consequences.** The file format goes to version 9, so an older malzeit neither opens a new board nor
joins its room. The server needs no change. The entry counts as one towards a room's limit of objects.
Code that takes the board's list from outside has to tell the entry from objects (`isObject` in
`web/src/engine/grid.ts`).
