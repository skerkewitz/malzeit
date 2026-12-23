# Proposal

## Why

A coding agent in a room reads the objects of the board, but not what they look like. Of handwriting it gets a box and
a number of points, so it cannot follow what people answer by drawing, and it cannot check its own drawing (issue #283).

## What Changes

- The agent's tool gets a command `look`. It saves a PNG of the board, of one frame or of an area, and prints the file's
  path and which part of the board it shows.
- The open tab of somebody in the room draws the picture. The server passes the question to one tab and the
  picture back, tries another tab when the first does not answer, limits size and number, and keeps nothing.
- The people in the room see that the agent looked: an eye at its avatar for a few seconds, and the time in the tooltip.
  Nobody is asked for permission.

Not part of this: saying in `read` what a stroke surrounds, and the pictures pasted onto the board (#295).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "See a picture of the board", "What a picture shows" and "When there is no picture" are new.
- `room-server`: "A picture of the board for a participant", "Which tab draws" and "Limits on pictures of the board" are new.
- `presence`: "Who looked at a picture" is new.

## Impact

- `agent/malzeit-room/room.py`, `SKILL.md`.
- `server/malzeit_server/rooms.py`: four messages, a timer. `handler.py`: a page says that it draws.
- `web/src/engine/export.ts` and the engine, `web/src/room/`, the row of people.
- The file format and the transport interface do not change.
- ADR-6HZYZN9P.
