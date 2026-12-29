# Design

## Context

See proposal.md. A room takes a picture under its hash before the change that names it (`room-server`, "Room pictures"). A browser makes every pasted
picture anew on a canvas, which the tool cannot do with Python's standard library (ADR-6HK9Y1XX).

## Goals / Non-Goals

**Goals:** a picture file on the board with one patch, that behaves as a pasted one.
**Non-Goals:** scaling, other formats, replacing the picture of an image on the board.

## Decisions

**The bytes of the file, without the metadata** (ADR-6JE60WXC). The segments and chunks that only tell something are left out; how a JPEG was turned stays, as
the picture would lie on its side without it.

**`file` is no property.** It stands beside the properties in `add` and becomes `picture`, `w`, `h` and `keepRatio` before the list is checked, so everything
that works on an image, such as `--free`, relative places and the warnings, sees a whole one. `objects.json` does not know it.

**Who reads the file.** The command makes the path whole, since `join` may run in another folder, and `join` reads the file, as it writes the pictures of `look`.
It reads each file once for a change, so what goes up is what was checked.

**The order.** The list is prepared, the pictures go up, and the list is prepared once more on the board as it is then, as others go on drawing during an
upload. A picture that the agent has put into the room before does not go again.

**The size of a window.** Pasted images take at most 80% of the board in view. No window is known to the tool: what a room passes on of a person's view depends on
their zoom. It takes 80% of a full HD screen, 1536 by 864, so that the same file always gets the same size, with `--try` too.

**The app's side.** `declaredSize` in `web/src/engine/picture.ts` reads how a JPEG was turned, as crops and SVG exports place the picture by that size, while the
drawing on the board takes the size of the decoded picture.

## Risks / Trade-offs

- [The second of two pictures finds the room full] → The change is not made; the first stays in the room, unseen, as after an undo.
- [A large picture over a slow line] → 60 seconds for each; the command waits as long.
- [Pictures of up to 16 million pixels, while the app stores at most 4 million] → What a room and every browser take already.
