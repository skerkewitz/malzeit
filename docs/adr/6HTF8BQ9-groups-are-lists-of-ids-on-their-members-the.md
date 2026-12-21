# ADR-6HTF8BQ9: Groups are lists of ids on their members, the drawing order is an optional key, and a lock is a guard of the browser

**Context.** "A relationship between objects is a property of the dependent object, and what
follows from it is derived on every board" (ADR-6HRMMRE9) decided that the board stays a flat list,
that the drawing order becomes an order key on each object, and that the server learns no new
patches. It left open which property a group is. Grouping (#70) and the drawing order (#78) are
built now, with locks beside them, and all three have to hold when several people arrange the same
objects at once.

**Decision.** Three optional properties, on every kind of object:

- `groups`: the ids of the groups the object is in, the innermost first. A group has no object of
  its own; it exists as long as at least two objects name it. When groups share only some of their
  members, which two people grouping at once can cause, they count as one group at the outermost
  level. Which group the user is inside is not kept anywhere: it follows from the selection.
- `order`: a fractional index. An object without one stands at the key `a0`, among the others
  without one in their order from the list, and no object is given `a0` itself. So a board nobody
  reordered holds no keys, and old boards need no step to become new ones. The list in memory stays
  as the server has it and is sorted for the screen, the tools and files. A new object gets a key
  only when something is above the middle.
- `locked`: true or absent. A lock counts for the whole outermost group. The browser refuses to
  change a locked object; the server does not know about locks, and anyone can unlock.

The file format becomes version 8.

**Alternatives.** A parent id with an object for each group, as in tldraw: it can form loops that
every board has to break the same way, and leaves empty groups to clean up. A key for every object
as soon as one is reordered: simpler to sort, but the first bring to front on a board of 2000
objects would send 2000 changes. Locks the server enforces: it would have to look into objects it
passes on unread, for a guard against slips and not against people.

**Consequences.** To the front or back changes only the objects moved. A single step between
objects without keys gives keys to the ones on the smaller side as well, once. Two people who group
the same object at once end with the later list, as for any property, so one of the two groups can
lose that object. A lock that arrives while someone drags the object does not stop that drag.
Versions before format 8 do not open these files or join these rooms (ADR-6HR66APX).
