# ADR-6HRMMRE9: A relationship between objects is a property of the dependent object, and what follows from it is derived on every board

**Context.** The board is a flat list of objects in drawing order, and the server knows only
how to add, remove and set them (ADR-6HPH4VR6). Today one relationship exists: the end of a
line or arrow can stick to another object, saved as a binding on the line (`start`, `end`). The
next steps of the second version add more: connectors (#77), groups that can nest (#70),
bring to front or back (#78) and frames. Up to now the browser that moved a shape also moved
the ends stuck to it, as changes of its own. Changes from the room were applied as they came.
So when Anna moved a rectangle while Ben stuck an arrow to it, and Ben's change reached the
server second, the arrow kept pointing at the old place on every board: bound, but drawn away
from its target (#45). An undo had the same gap: Anna undoing her move left Ben's arrow
behind. Drawing order is the position in the list, given only when an object is added; nothing
reorders it yet. #70 asked whether the board should stay a flat list or become a tree where
groups and frames hold their children.

**Decision.** A relationship between objects is one property of the object that depends on
the other: a line end's binding, an object's group, its frame, its order key. What follows
from it is derived from the board itself, by the same function on every browser, whenever the
board changes, whether by the browser's own change, a change from the room, an undo or a redo:
where a bound end is, which objects belong to a group or frame, the drawing order. Nobody sends
a change to keep a derived value right. The board stays a flat list of objects, and the server
stays as it is. A reference to an object that is not there is ignored while it is missing, and
works again if the object comes back by an undo. Where a derivation can loop, as with groups
inside groups, it breaks the loop the same way on every board.

For bound ends this means: the coordinates of a bound end are a copy of where its target puts
it. Each browser puts every bound end on its target after each change to the board. The
browser that moves a target still records the ends it moves as part of its own step, so the
server's copy is right in the usual case, and saved files hold the derived places.

Drawing order will be an order key on each object: a string that sorts between its
neighbours (fractional indexing), with the id deciding between equal keys, and an object
without a key keeping its place from the list. Bring to front or back sets the key, so the last
value wins as for any property. The keys are built with #78, which is the first feature that
reorders; until then the list's order stays the drawing order.

This answers #70's question with the flat list. Which property a group is, a parent id as in
tldraw or the list of an object's groups innermost first as in Excalidraw (which cannot form a
loop), is left to #70.

**Alternatives.** A tree in which groups and frames hold their children: moving an object
between containers needs a new `move` patch in the server and in both rule sets (rooms.py and
patch.ts), the server must refuse loops, and the file needs a new version with a migration. A
list of children kept as an ordinary property would lose members when two people group at
once, since the last value of a property wins. A tree also makes neither drawing nor hit tests
faster (#67). A table of memberships beside the objects, like the pictures of images: the same
meaning as a property on the object, but with a second collection and new patch kinds. Fixing
bound ends by sending changes when a browser sees one out of place: every browser would send
the same fix, and the fixes would race each other. For drawing order, a reorder as a removal
and a new add would bring back an object a colleague deleted in the meantime, since an add of
an id that is not there applies; a `move` patch would change the server.

**Consequences.** The rules of a room stay as ADR-6HM0645P says: each relationship is a
property, so the last value wins, deletion wins, and a person's undo restores their old value.
An undone move now takes the arrows stuck to the object along, also those a colleague drew to
its new place. The server's copy of a line can hold an end's old place for a while; the
browsers never draw it there, and the shared cases in `testdata/rooms/` show both boards. Every
file version written so far is read as before, and an end bound to an object gets its place
from that object on reading. A derived value depends on the browser where it depends on
measuring text, as the end on a text object does. Each new relationship adds an optional
property, so the file format grows without a new structure. Deriving runs over the whole board
after each change; ADR-6HPH4XF4's benchmark decides when that needs to become cheaper.
