# Proposal

## Why

When a coding agent takes its change back, a note it had added goes with the words somebody else has written in it since,
and the tool does not say so (issue #387). It also refuses the colour names it offers for a shape's text colour, and takes
none for a fill (issue #386).

## What Changes

- `undo` keeps an object that the agent added when somebody else changed it, stuck a connector to it or put something into it
  as a frame, and says why. All else the change added goes, as before.
- Every colour of an object takes every colour name the tool knows, and the message about a wrong colour lists them.
- The file format, the server and the browser app do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "What others did to an added object" and "Colours by their names" are new; "Take back a change" points to the
  first.

## Impact

- `agent/malzeit-room/`: `board.py`, `objects.py`, `objects.json`, `room.py` and `SKILL.md`, with their tests.
- `README.md`, a browser test, and a new record (ADR-6J3C6DPN).
