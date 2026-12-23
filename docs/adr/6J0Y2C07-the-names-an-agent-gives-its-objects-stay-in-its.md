# ADR-6J0Y2C07: The names an agent gives its objects stay in its tool

**Context.** A coding agent names the objects it adds, so that the rest of its list can refer to them. After the
change it had to go on with the ids from the answer, which made correcting a drawing of 80 objects a search by text and
place (issue #331). For names to last, something has to keep them.

**Decision.** The part of `room.py` that stays in the room (ADR-6HYG7N48) keeps the names, for as long as it is there.
It turns them into ids before it sends anything, so neither the room, the file nor the other people get them. A name
given again means the newer object, and the answer says that it moved. A whole id wins over a name, and a name over the
start of an id. A name whose object is gone is refused and never falls back to the start of an id.

**Alternatives.** A name as a property of the object: it would outlast the stay and every agent could use it, but it
would be a change of the file format for something only a tool reads, and two agents could give the same name to
different objects. A file beside the tool: names would outlast the stay, but the file would have to be matched to rooms
and cleaned up. Refusing a name given twice: catches mistakes, but a script that is run again after `undo` uses all its
names again.

**Consequences.** An agent that leaves and joins again starts without names and finds its objects by id or text. Two
agents in one room do not know each other's names. An agent can use a name twice by mistake and lose the first object's
name; the answer shows the earlier id, and `undo` gives the name back.
