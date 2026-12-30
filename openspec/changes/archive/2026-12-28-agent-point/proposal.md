# Proposal

## Why

An agent that explains a drawing can only describe in its own window which box it means. People in a room point at it. The only way the
agent has today is to draw a mark, which changes the board and has to be taken away again (issue #542).

## What Changes

- The agent's tool gets a command `point`. It shows the people in the room one or more objects, one after the other, or a place on the
  board: the agent's pointer comes in, draws a laser trail round the object and rests beside it.
- It stays 5 seconds at each, or as long as the agent says, and then goes by itself.
- The answer says whose view the place was outside of, and whose view the tool does not know. It never moves anybody's view.

How it looks and how long it stays was tried in a room first. No key and no control is new.

Not part of this: drawing marks, moving views, and seeing what others changed (issue #541).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Point at something" and the six requirements after it, on how, how long and for whom the agent points, are new.

## Impact

- `agent/malzeit-room/`: `room.py`, a new `pointing.py`, `SKILL.md`.
- The server, the browser app, the messages and the file format do not change: a pointer and a trail are `presence` messages as a browser sends them.
- ADR-6JDZVTSS.
