# ADR-6HTPMGRK: What things snap to is a choice of each browser, and the grid is not part of the board

**Context.** Things that are moved, resized or drawn now snap to the objects around them and, when it
is on, to a grid (#79). The grid and the snapping could belong to the board, and so to everyone in a room
and to the file, or to the person looking. In a room several people work on one board, and
`docs/vision.md` wants the canvas plain white.

**Decision.** Whether things snap to objects and whether the grid is on are settings of the browser,
kept in its local storage for every board. They are not in the file, not in the room and not in the
undo history, and an exported image leaves the grid out. Snapping to objects is on at first, the grid
is off. What snapping leaves behind is the place an object has, which is a plain change like any
other, so the server and the other browsers know nothing of it.

**Alternatives.** The grid as a property of the board, for everyone in the room: people would switch it
on and off for each other, the file format would need a new version, and a sketch opened later would
come with lines nobody asked for. Snapping to objects off at first, as in Excalidraw: whoever does not
know it is there keeps lining boxes up by hand, which is the problem #79 describes.

**Consequences.** The file format stays at version 8. Two people in a room can place things by
different rules, one on the grid and one not. The grid's step is the same on every board; one per
board would need a new decision.
