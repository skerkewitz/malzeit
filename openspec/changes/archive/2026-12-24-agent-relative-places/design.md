# Design

## Context

The tool turns an agent's list into patches with places on the board (`_Request` in `board.py`). `holders` tells which
frame each object is in (ADR-6J0YKWCT). In the browser a moved frame takes `withContents` along, without a look at locks.

## Goals / Non-Goals

**Goals:** the agent does no sums for frames, and a frame moves as it does in the browser.

**Non-Goals:** relative places in the room or the file; putting objects into a frame by where they lie, which a browser
does when something is dropped.

## Decisions

- **The tool works the places out** (ADR-6J13PW9N), patch by patch in the order of the list. A relative place becomes one
  on the board as soon as its patch is read, from where the frame is then. When the frame moves further down the list, the
  object goes along, so its place relative to the frame holds in the end.
- **What a frame holds** is what it holds at that point of the list: an object taken out before the move stays.
- **A place on the board wins on each axis.** With `x` given and `y` not, the object goes along in `y`. What an inner
  frame holds moves as far as that frame does.
- **The frame has to come first in the list.** Ends and `frame` may name objects further down, but a place cannot be
  worked out from a frame without one. The tool says so.
- **Connectors:** control points and moved segments count from the ends already, so only the ends are moved. An end that
  sticks to something outside the frame stays there, as in the browser.
- **`read --relative` rounds** to a millionth. When such a place comes back within a hundred-thousandth of where the
  object is, it stays exactly there.
- **`--free`** leaves an object alone that is relative to a frame on the board. An object on the board cannot be placed
  relative to a new frame with `--free`, as only new objects move there; that is refused.
- **Undo** takes back what went along, also a locked object. A step now notes whether its object was locked after the
  change, so that only a lock set since holds it.

## Risks

- A list written for the earlier tool that moves a frame and not its contents now moves them. That is the point of the
  change; the skill says it.
- If somebody locks the frame after the agent moved it, `undo` leaves the frame and puts its other contents back.
