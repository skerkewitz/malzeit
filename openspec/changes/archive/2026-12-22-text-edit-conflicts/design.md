# Design

## Context

A text is written in a `<textarea>` over the canvas (`engine/tools/field.ts`), owned by the
note tool, the shape writer or the text tool. The tool keeps the object as it was when the
field opened and records one update when it closes, so undo sees one step. Until then the
others see nothing: `Engine.progress()` leaves out objects being written. The board keeps the
writer's own copy of an object on screen over a change from the room (`Board.rebuild`), and the
recorded update is the difference between the object at opening and at closing
(`patchesOf`), so a colleague's text is replaced only when one's own text differs from the
one opened. That last point already holds today; what is missing is noticing it and asking.

Patches set whole properties (ADR-6HM0645P), and `text` is one property.

## Goals / Non-Goals

**Goals:**
- See who writes where, and never lose a colleague's text without the writer choosing it.
- Keep the check on whole texts, so that formatted text (#82) can use it unchanged.

**Non-Goals:**
- Merging two texts, or typing in the same text together character by character.
- Locking an object while someone writes in it.
- Frame names and diagram sources: frame names are short, and a diagram's source is shown to
  the others while it is edited, so the second editor sees the first one's work.
- Undo of a text step after someone else changed the text later: it still puts one's own old
  text back, as ADR-6HM0645P accepts.

## Decisions

**Who writes where travels with the pointer.** The presence message gets a field `editing`:
the id of the object being written, or null. It is sent at the same pace as the pointer, the
server checks that it is an id or null and passes it on with the pointer and the view. A
separate message type would need its own throttle and its own cleanup when someone leaves;
presence already has both. Work in progress was the other place, but it carries objects, and
an empty one means "nothing to draw".

**The outline is drawn on the live layer, in screen pixels.** It is drawn with the pointers,
so its line and label keep their size at every zoom, and a moving pointer does not redraw the
board.

**The writer compares three texts at the end.** The base is the object's text when the field
opened, theirs is the text of the object on the shared board when it closes, mine is the
field. When theirs differs from the base, and mine from both, it is a conflict. Comparing
whole strings makes the check independent of what a text means, so Markdown later only
changes what a text is, not the check. A three-way merge by lines was the alternative; it was
set aside for now (a merge can surprise people, and the dialog is needed for real overlaps
anyway). It can be added later in the same place.

**The field learns at once.** After each board from the room, the engine asks the open writer
to compare base and theirs. When they first differ, the field shows a line above itself with
the name of the person whose change set the text. The session knows who sent each change, so
it hands the engine, with the board, the names of the people whose changes touched which
objects. Without a name (a change replayed after reconnecting) the line says "Someone".

**On a conflict the tool records everything but the text, and the UI asks.** The writer closes
its field as usual, records the other changes of the session (a note's colour), shows the
shared object again and hands the engine a conflict: the object's id, mine, theirs and the
name. The engine passes it to the UI, which shows a modal dialog; its answer goes back through
`Engine.resolveText`. Keep mine sets the text (a shape's height grows with it as when writing,
an empty text removes a text object); keep both adds a copy made as a duplicate is made
(`duplicatesOf`) with mine as its text; keep theirs changes nothing. The dialog is in the UI
because the engine holds no Svelte (ADR-6HK9Y68F). Asking inside the field, before it closes,
was the other way, but the field closes on a click elsewhere or on blur, where nobody would
want a question to stop the click.

**Escape keeps both.** It is the one answer that loses nothing.

**No new file format.** Nothing here is saved; the format stays at version 12.

## Risks / Trade-offs

- [The question interrupts the call] → It appears only when both really changed the same
  text, which the outline already makes rare.
- [The object is deleted while the dialog is open] → Deletion wins (ADR-6HM0645P): keep mine
  does nothing; keep both still adds the copy from the object as it was, so the text is not
  lost.
- [A writer leaves the room with a conflict open] → Leaving finishes the field; the dialog
  then shows over the board the browser keeps, and the copy lands on that board, not the
  room's.
- [Older browsers in the room send no `editing`] → The server takes the field as missing, and
  their writing shows no outline; the version rule of the room keeps such mixes short.
