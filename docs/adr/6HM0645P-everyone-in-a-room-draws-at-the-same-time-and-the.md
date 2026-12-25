# ADR-6HM0645P: Everyone in a room draws at the same time, and the server orders the changes

**Supersedes.** ADR-6HK9Y421

**Context.** ADR-6HK9Y421 let one person at a time change the board and had the others watch,
because it avoided conflicts. When the owner looked at how rooms would be used, that turned
out to be too narrow: in a call with eight people, any of them may want to add a note or an
arrow at the same moment, and asking for control first would stop the conversation. Figma,
Excalidraw, tldraw and Liveblocks all let everyone edit at once and settle conflicts the same
way: a server puts the changes in one order, the last value of a property wins, deletion
wins, and each person undoes only their own steps. malzeit has a server in every room anyway.

**Decision.** Everyone in a room changes the board at the same time. A change leaves the
browser as patches (an object added, an object removed, properties set to new values), and
the server applies them one at a time in the order they arrive and sends them to everyone in
that order. A property ends with the value set last; an object's place and size count as one
property, so two moves of one note never mix. A deleted object stays deleted, and a change to
it is dropped. Each person's undo and redo hold only their own changes; undoing a step whose
object a colleague has deleted does nothing. The own change shows at once and is never
undone on screen before the server's copy arrives. Work in progress (a stroke being drawn, a
note being dragged) is shown to the others while it happens, and the pointers of everyone in
the room are shown on the board.

**Alternatives.** Keep one driver and hand over control (ADR-6HK9Y421): simplest, but it
does not fit how the owner wants rooms used. Locking an object while someone edits it: more
messages and a stuck lock when a browser goes away, for conflicts that are rare and that the
last value settles well enough. CRDTs such as Yjs: they order changes without a server, which
malzeit does not need, and would add a library and a second model of the board. Whole objects
instead of patches: a move would undo a colleague's recolour of the same note.

**Consequences.** The board can change under a person's hands: a note being dragged can be
deleted by a colleague, and the drag then ends. A person's undo can put a note back where it
was even after a colleague drew an arrow to its new place, as in Figma and Miro. Every
browser keeps the confirmed board and its own pending changes apart and puts the pending ones
back on top after each change from the server. The server sends every change and pointer to
every person in the room, so its traffic grows with the square of the room's size; eight
people is the size tested. This supersedes ADR-6HK9Y421.
