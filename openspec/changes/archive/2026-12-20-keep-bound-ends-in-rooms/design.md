# Design

## Context

ADR-6HRMMRE9 decides that a relationship is a property of the dependent object and that what
follows from it is derived on every board. A stuck end is the first case: `start` and `end` on
a line are the property, and the end's coordinates are what follows. Today `followUps` in
`connectors.ts` moves ends only for the browser's own change (`recordWithFollowUps` in
`engine.ts`) and during a drag (`liveChange`). `Board` keeps the shared board (the room's board
plus pending own changes) and the objects on screen, which it rebuilds from the shared board
after a change from the room (`receive`) and after undo and redo.

## Goals / Non-Goals

**Goals:**
- The same place for every stuck end on every board, for any order of changes.
- No new messages, no server change, no file format change.

**Non-Goals:**
- Order keys and groups (ADR-6HRMMRE9 leaves them to #78 and #70).
- Making the derivation incremental.

## Decisions

- **Place the ends in the shared board, when it changes.** `Board` takes a function that
  puts derived values in place on a list of objects and returns the ids it changed; the engine
  passes `placeBoundEnds` with its text measure. `Board` runs it on the shared board after
  `record`, `undo`, `redo`, `receive` and `replace`, before it rebuilds the objects on screen.
  So drawing, hit tests, selection, export and saving all see the placed ends without each
  calling a function of their own. Placing at every frame instead would touch every reader of
  `board.objects`.
- **Keep the follow-ups of the own change.** The browser that moves an object still records the
  ends it moves in the same step. The server's copy stays right in the usual case, and the undo
  step stays one step.
- **A dangling binding is ignored, not removed.** Removing it would be a change nobody made. It
  comes back to life when an undo restores the object.
- **Objects the derivation replaced count as settled.** After `record`, the ids the derivation
  changed are settled with the others, so the screen does not take them for a gesture's
  changes.

## Risks / Trade-offs

- [The server's copy of a line can hold an old place] → Browsers never draw it there; the shared
  case `bindings.json` shows both boards.
- [A pass over the whole board after each change] → It returns at once when no line is bound;
  otherwise one map of the board, as `receive` already builds. The big-board test keeps watch.
- [An end on a text object depends on the browser's text measure] → As before for own changes;
  the difference is a fraction of a pixel between browsers with the same fonts.
