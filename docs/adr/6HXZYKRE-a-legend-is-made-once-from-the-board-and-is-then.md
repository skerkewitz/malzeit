# ADR-6HXZYKRE: A legend is made once from the board and is then an ordinary group

**Context.** Someone who gets an exported picture has no malzeit to look up what its shapes mean, so the
board can get a legend (issue #219). The board goes on changing after that.

**Decision.** Insert legend looks at the board once and adds texts, shapes and arrows as one group. From then
on they are ordinary objects. Nothing marks the group as a legend, and it does not change when other meanings
are used.

**Alternatives.** A legend that follows the board: an object type of its own, always right in an exported
picture. It would change its size by itself and could end up on top of other objects. Nobody could shorten it or
write their own words into it, and it would need rules for undo and for rooms, where a change by one person
changes it for all. A legend drawn only into the export: always right and never in the way, but it cannot be
seen or arranged before the export.

**Consequences.** A legend goes out of date when a new meaning is used; the user deletes it and inserts it
again. Since nothing marks an old legend, its own samples count as used meanings for the next one. The file
format does not change, and a later malzeit that wants legends to follow has to tell them apart from today's.
