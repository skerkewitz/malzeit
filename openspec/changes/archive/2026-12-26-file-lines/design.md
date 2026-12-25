# Design

## Context

`boardData` in `web/src/engine/format.ts` makes the data of a board for files and for the clipboard, and Save turned it into
text with `JSON.stringify`. The lasting decisions are in ADR-6J683VJX.

Tried out before deciding on an order: a shape has `fill`, `text`, `angle`, `locked`. Its fill and angle are taken away and
that is undone. Then `fill` and `angle` come last, and after opening the file they are back in their places. A `set` from a
room does the same, since `withProps` in `patch.ts` deletes and adds properties. So the order does change.

## Goals / Non-Goals

**Goals:** a small diff for a small change; a place where issue #527 can add a description and tags.
**Non-Goals:** merging boards; readable strokes and pictures, which stay long lines.

## Decisions

**`fileText` lays out the data; `boardData` stays as it is.** The clipboard goes on writing the same data compactly. In
`fileText` only `objects` and `images` are broken into lines. Any other property at the top gets one line, so a new one
only has to be added to the data.
**`id`, `type`, then by name**, in nested objects too. Lists keep their order, as it means something.
**The comma stands at the start of a line.** At the end, adding an object on top would also change the line before it, which
can be a long stroke.
**What opening drops is not written.** When one person deletes an object while another sticks an arrow to it, the arrow
keeps an end that names nothing. Random runs of `convergence.test.ts` left such ends on 13% of the boards. Opening a file
drops them, so the next save would differ. `boardData` now leaves them out, and the opacity of a group an object is no longer in.
The clipboard's data loses them as well, which changes nothing, as pasting dropped them.

## Risks / Trade-offs

- [The first save of an older board changes the whole file] → Once per file, and it could not be avoided.
- [Two people who both add objects on top get a conflict in Git] → Both lines are to be kept; that is easy to see now.
