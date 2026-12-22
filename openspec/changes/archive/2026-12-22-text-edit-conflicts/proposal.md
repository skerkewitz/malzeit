# Proposal

## Why

The text of a note, a shape or a text object travels to the others only when its writer
finishes it, and the writer's own open field wins over a change that arrives meanwhile. When two
people write in the same object, the one who finishes later replaces the other's text, and
neither sees that it happened (issue #47). Formatted text with Markdown (#82) will make texts
longer and the loss worse, so this comes first.

## What Changes

- While someone writes in a note, a shape or a text, everyone else in the room sees that object
  outlined in the writer's colour with the writer's name. Nothing is locked: the others can
  still open it.
- When the text of the object changes in the room while the field is open, the field says at
  once who changed it ("Anna changed this text").
- When the writer finishes and their text differs from both the text they started from and the
  text now on the board, it does not replace the other text silently. A dialog asks: keep mine,
  keep Anna's, or keep both, where both puts the writer's text into a copy of the object next
  to it. Escape keeps both, so nothing is lost.
- The presence message a browser sends carries the id of the object it writes in; the server
  checks it and passes it on.
- Undo stays as ADR-6HM0645P has it: undoing one's own text step puts one's old text back,
  also over a later change by someone else.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `presence`: a new requirement, "Who is writing": the outline and name on the object someone
  writes in.
- `shared-board`: new requirements "A text changed while it is open", "Asked before a text is
  replaced" and "What keeping both and keeping one leave".

## Impact

- `web/src/engine/`: the note, shape-text and text tools compare the text they started from
  with the text on the board; the field shows the line; the engine draws the others' outlines
  and hands a conflict to the UI; a new call resolves it.
- `web/src/room/session.ts`: the id being written goes into presence messages, and the names
  of the people whose changes touched an object go to the engine with the board.
- `web/src/ui/`: a new dialog for the question.
- `server/malzeit_server/rooms.py`: checks and passes on the new field of a presence message;
  `testdata/rooms/messages.json` gets its cases.
- No change of the file format: who writes where is not saved.
- A new decision record: text conflicts are found and asked about, without a CRDT and without
  locks, on top of ADR-6HM0645P.
