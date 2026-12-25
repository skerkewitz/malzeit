# Proposal

## Why

People say "convert this note" to their coding agent and mean what they have selected. The agent cannot know it: it has to find the
note by its text, or its user copies the start of the ID out of the inspector (issue #285).

## What Changes

- The agent's tool gets a command `selection <screen name>`. It prints the objects that person has selected, each as `read` prints it,
  or that nothing is selected.
- The server passes the question to the page of that one person and the answer back. It keeps nothing. The way is the one of the question for a
  picture of the board (ADR-6HZYZN9P), with the same limits.
- When several people have the name, nobody has it, or the page does not answer, the tool says so and guesses nothing.
- The person who was asked sees the eye at the agent's avatar, and the time in its tooltip. The others see nothing.

Not part of this: showing people's selections to each other, and asking the agent from the board (issue #284). No key and no control is new.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Know what a person has selected" and "When the selection is not known" are new.
- `room-server`: "A person's selection for a participant" and "Whose page tells a selection" are new; "Limits on pictures of the board" counts these questions too.
- `presence`: "Who asked for your selection" is new.

## Impact

- `agent/malzeit-room/room.py`, `SKILL.md`.
- `server/malzeit_server/rooms.py`: four messages beside those for pictures. `handler.py`: a page says that it can tell its selection.
- `web/src/room/`, the row of people.
- The file format and the transport interface do not change.
- ADR-6J3ZCCPQ.
