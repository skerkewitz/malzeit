# ADR-6J2ZX14D: What is ready late may also change objects, through the same place in the engine

**Context.** ADR-6J2T828A gave everything that waits before it adds objects one place, `web/src/engine/arrivals.ts`. A
look chosen for a diagram, and a pasted style that has one, wait as well, since the diagram's size follows from
Mermaid's drawing of it. They change objects that are there. During a drag the change was refused, and the look and
everything else in the pasted style were lost without a word (issue #410).

**Decision.** `arrivals.change` makes such a change. Its caller says what there is to wait for, given the board as it
is, and is asked again after every wait: a drawing can be out of date by the end of a drag, because someone in the room
changed the source. When nothing is left to wait for and no drag is in progress, the change is worked out from
the board of that moment and made as a step of its own. A style asked for later waits for the earlier ones that share an
object with it, so the last one wins. When another board is open by then, the change is dropped without a message.

**Alternatives.** Letting `arrivals.add` take a change in place of objects: what it adds is worked out once and then put on
the board, with no way to wait again, and what it returns, selected or beside, means nothing for a change.
Dropping an earlier look once a later one is asked for: a pasted style also has attributes that the later one
does not replace. A message when the change is dropped, as for a lost picture: nothing the user made is missing, the
diagram shows which look it has, and choosing it again takes one click.

**Consequences.** New code that waits and then changes objects uses `arrivals.change`. A style without a look, pasted
onto an object that still waits for an earlier style, waits with it. Two looks chosen one after the other are two steps
in the history. A board shared while a look is on its way keeps the old look.
