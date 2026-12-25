# Design

## Context

See proposal.md. A drag with the Select tool moves and scales the selection in `tools/select.ts`, with rules for frames,
stuck ends, growing shapes and cropped images. The frame an object is in is a property of the object (ADR-6HRMMRE9).

## Goals / Non-Goals

**Goals:** exact numbers for what a drag does by hand, with the same outcome.

**Non-Goals:** sums in the fields, moving with the arrow keys (#405), rotation.

## Decisions

**One code for drags and typed values.** What moving and scaling make of the objects is in `dragged.ts`, which the Select tool
and the typed values both call. The alternative, a command of its own, would drift from the drag.

**The box is that of the selection**, along the centre of its lines, as the handles use it. So a rectangle 200 wide says 200,
whatever its outline's width is.

**X and Y count from the innermost frame that all selected objects are in.** Only the fields do; the file keeps the
board's coordinates. A new decision record says so. The coding agent's tool calls such places relative as well.

**The fields read what the page shows, not the shared board.** `placeOf` takes the objects with what is being dragged, by
the user or by others, after every frame drawn, as the quick bar does for its place.

**A typed value does not snap, and is 1 at least.** A drag stops at 8 pixels on the screen, but a number has to give the same
size at every zoom. With kept proportions the side that reaches 1 first holds the other, so the ratio stays. What is that small
stays usable: a press near its middle moves it instead of taking a handle, and a drag of a handle goes on from its size.

**A single text:** W sets its width, as dragging a side does. H scales the text, as dragging a corner does, since the height
follows from the lines and the size.

## Risks / Trade-offs

- [The lock looks like the one that protects objects] → It stands beside W and H, its tooltip says Keep proportions, and
  a locked object shows only that it is locked.
- [An object moved by a number can leave its frame, and X then counts from elsewhere] → The same as after a drag; the tint goes away with it.

## Migration Plan

None: no stored data changes.
