# Proposal

## Why

Every place a coding agent gives is one on the board (issue #328). An agent that fills a frame adds the frame's place to
each object itself, and when it moves a frame, what the frame holds stays behind, though in the browser it goes along.
Making one frame taller and moving the ones below it down took new places for well over a hundred objects.

## What Changes

- A patch that adds or sets an object can say that its places count from the top left corner of the object's frame.
- **BREAKING** for lists that relied on it: setting the `x` or `y` of a frame takes along what it holds, through all
  levels and locked objects too. An object that the same list gives a place has that place.
- `read --relative` gives places relative to the frame, in the form a patch takes back.
- The file format, the server and the browser app do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Places relative to a frame", "Move a frame with what it holds" and "Read places relative to the frame"
  are new; "Locked objects", "Find a free place" and "Take back a change" say what follows for them.

## Impact

- `agent/malzeit-room/board.py`, `room.py` and `SKILL.md`, with their tests.
- `README.md`, `docs/missing-features.md`, and a new record (ADR-6J13PW9N).
