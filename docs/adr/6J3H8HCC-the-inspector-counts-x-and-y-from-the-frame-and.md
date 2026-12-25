# ADR-6J3H8HCC: The inspector counts X and Y from the frame, and the board keeps its own coordinates

**Context.** The inspector shows the position and size of the selection as numbers and takes typed ones (issue #406). The board
has one origin that never moves. For an object in a frame, a place on the board says little: it changes with every move of the
frame, and two frames laid out alike have different numbers. Which frame an object is in is the object's own property
(ADR-6HRMMRE9), and frames can be in frames (ADR-6J0YKWCT). The coding agent's tool gives such places as relative on request.

**Decision.**

- X and Y are the top left corner of the box around the selection. They count from the top left corner of the innermost frame
  that all selected objects are in, and from the board's origin when there is none. A tint and the tooltip say which it is.
- Only the fields count that way. Objects keep the board's coordinates on the board, in files and in rooms.
- A typed value goes through the same code as a drag (`web/src/engine/dragged.ts`), so that frames, stuck ends, growing shapes and
  cropped images behave the same. It does not snap.

**Alternatives.**

- Always the board's origin: simple, but the numbers in a frame then mean nothing to the person who lays it out.
- Places relative to the frame in the file as well: every move of a frame would be read differently by older versions, and an
  object whose frame somebody else deletes at the same time would jump.
- The middle of the object, as Miro's interface for developers has it: a new size would change X and Y in the fields.

**Consequences.** An object moved out of its frame shows other numbers although it lies where it was dropped. The file format does
not change. A new rule for what a drag does belongs in `dragged.ts`, so that it holds for typed values too.
