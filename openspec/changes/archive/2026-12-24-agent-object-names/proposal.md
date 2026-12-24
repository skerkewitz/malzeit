# Proposal

## Why

The name a coding agent gives a new object holds for one change only (issue #331). From then on the agent has to use
the id the answer gave it. After a drawing of 80 objects, correcting three details took a script that found the objects
again by their text and place, and agents correct their drawings nearly every time they look at them.

## What Changes

- The names an agent gives to new objects hold in every later change until it leaves the room.
- They work wherever the tool takes an id: in `set` and `remove`, for the ends of connectors, for `frame`, and in
  `look --frame`.
- A name given again means the newer object. The answer says which names moved, and from which object.
- A whole id wins over a name, and a name over the start of an id. A name whose object is gone is refused, and the tool
  says so.
- `read` shows the name of an object beside its id.
- The file format, the server and the browser app do not change. The names of groups are no ids and stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Names last while the agent is in the room" is new; "Refer to objects" and "Take back a change" point to
  it.

## Impact

- `agent/malzeit-room/board.py`, `room.py` and `SKILL.md`, with their tests.
- `README.md`, and a new record on where the names are kept (ADR-6J0Y2C07).
