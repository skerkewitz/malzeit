# Proposal

## Why

A file of 5 MB cannot be opened in an empty room, and the message says that the room is full (issue #377).
Share says that every room is in use when ten new rooms wait to be joined, and not that a minute helps
(issue #378). Both times the page guesses the cause from a status that has several.

## What Changes

- A change may be as large as a board: requests with a new room or messages take 24 MB instead of 4, and a change takes
  40,000 patches instead of 20,000. Pictures keep their 4 MB.
- An event stream is no longer closed for one large change: its bound of 8 MB leaves out the largest event that waits.
- Requests above 4 MB are read as JSON and applied one at a time, so that the server's memory stays within bounds.
- A refusal names its reason in the header `Malzeit-Refusal`. The page says by it that a change is too large to
  send, that the board is full, that every room is in use, or that too many rooms wait to be joined.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-server`: the size of a request, the reason of a refusal, the patches of a change, and what may wait for a stream.
- `rooms`: Share says which of the two reasons there is no room for.
- `shared-board`: a large board opened in a room, and the message for a change too large to send.

## Impact

- `server/malzeit_server/rooms.py`, `handler.py` and `server.py`, `web/src/room/`, and the largest command of the agent's tool.
- The README, with the size a reverse proxy has to let through.
- Older pages and tools see the statuses and texts they know. The file format does not change.
- ADR-6J34Q7W0 and ADR-6J34Q8J8 are new and hold the design; there is no design document.
