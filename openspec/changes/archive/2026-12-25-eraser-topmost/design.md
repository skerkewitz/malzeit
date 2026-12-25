# Design

## Context

`EraserTool` looks at every object at every step of a drag, removes from `board.objects` what the pointer touches, and records one
`remove` when the button comes up. `fading` lists what a press would remove.

## Decisions

- **The rule for drags** is ADR-6J5DN9X4.
- **One search for both.** The click and the faint look ask the same function for the topmost object, so they cannot differ. A drag asks it
  with the list of objects and the locks as they were at the press.
- **The present object is what goes.** Objects are never changed in place, so a copy of the list is the board at the press. The object found
  in it is looked up by its id on the present board; is it gone, nothing happens. Has somebody changed it, the pointer must
  touch it as it is now, and it must not be locked.
- **At the release** what somebody deleted and brought back meanwhile, so that it shows again, is not part of the recorded change.

## Risks

- Lines close together: the eraser looked at a place every 6 screen pixels, which is enough to touch every line, but not to have
  every line on top once. It now looks at every screen pixel.
- Speed: that would cost six times as much. So for each piece of the way as long as the reach the board is searched once, as
  before, for what can be touched on it, and only those few are looked at for every pixel. The search ends at an object that is touched
  all along the piece. Objects already erased stay in the list that is searched. A drag over a board of 450 objects,
  300 of them pen strokes of about 250 points, took 1.4 and 2.3 ms a move, against 1.7 and 2.9 ms before.
