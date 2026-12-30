# Proposal

## Why

Through the agent's tool a patch removes one object. To replace a popup of a mockup, an agent had to read the board, collect the ids of up to 80 parts and
list them, and an id that it missed stayed behind (issue #524).

## What Changes

- `{"remove": id, "contents": true}` removes a frame with everything in it, through all levels.
- `{"remove_group": name}` removes every object of a group, with `"frame": id` only those in that frame, and with `"contents": true` also what
  the frames of the group hold.
- Objects that are not the agent's alone are not removed silently: the patch is refused and names them, unless it says `"others": true`.
- The answer says how many objects went, and names those of other people.

A plain `remove` stays as it is. No key and no control is new.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Remove a group, or a frame with all it holds", "What others made is not removed silently" and "Which objects are the agent's alone" are new.

## Impact

- `agent/malzeit-room/`: `board.py`, `since.py`, `room.py`, `SKILL.md`.
- The server, the browser app and the file format do not change.
