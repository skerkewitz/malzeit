# Proposal

## Why

The skill tells the agent to read the board again before each change, because people draw while it thinks. On a large board that is a long
list with little new in it, and the agent has to find the difference itself (issue #541).

## What Changes

- `room.py read --changes` tells only what others changed since the agent last read the whole board: the objects added, the new values of the
  properties that were set, the objects removed, the description and the tags, and who did each.
- The agent's own changes are left out, and so is what came and went in between.
- After a lost connection it still tells what differs, and says that it is not known who did that part.
- The answer of `change` says how many objects others changed since the last read, when there are any.
- The skill recommends `read --changes` before each change after the first `read`.

Not part of this: waiting for a change, and removing a group or a frame with what it holds (issue #524). No key and no control is new.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Read what others changed", "Only what others made of the board", "Since the last read", "Who changed it after a lost connection" and "A change tells that others
  changed something" are new.

## Impact

- `agent/malzeit-room/`: `since.py` is new; `room.py`, `board.py`, `SKILL.md`.
- The server, the browser app and the file format do not change.
- ADR-6JDYXCM0.
