# ADR-6J2T828A: What is ready late is added without touching what the user does by then, through one place in the engine

**Context.** Some things the user asks for are ready only later: Mermaid's code has to be fetched before pasted text
can be told from a diagram or a new diagram can be drawn, and a pasted picture has to be decoded and encoded. The code
that waited then did one of two things. It gave up when a drag was in progress, so that the picture or the diagram was
lost without a word (issue #358). Or it added its objects as a paste that is ready at once does, with Select and
the new object selected, which closed the note being written, took over the drag and threw away a polygon (issue #359).

**Decision.** Whatever waits before it adds objects goes through `web/src/engine/arrivals.ts`. That keeps the tool, the
selection and the number of the user's changes from the moment of asking. If they are the same when the objects are
ready and the user is in the middle of nothing, the objects are added and selected as if they had been ready at once.
Otherwise they are added as a step of their own, and nothing else changes: not the tool, the selection, the view or
the focus, and no editor opens. During a drag they wait for its end, however it ends. What one arrival changes does
not count as the user's doing for the next. When another board is open by then, nothing is added and a message says so.

**Alternatives.** Adding during the drag as well: the tools hold on to the objects and the places they started with,
and each of them would have to cope with a board that changes under it by the user's own hand. Selecting the arrival once
the user has finished: the selection would change at a moment the user does not expect, seconds after the paste.
A placeholder on the board until the object is ready: it shows that something is coming, but it would be an object the
room and the history have to know about. Loading Mermaid with the page: every visit would fetch it, and pictures would
still be late.

**Consequences.** New code that waits and then adds objects uses `arrivals.add` and never `addSelected`. A tool with
something open that is neither a drag nor a field says so with `begun`. A stroke finished while a picture was on its
way counts as going on, so the picture is then not selected. Sharing a board puts the room's board in place of the own one,
so something still on its way at that moment is not added, and the message says so.
