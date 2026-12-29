# Design

## Context

Where the difference is worked out and why is decided in ADR-6JDYXCM0. This file holds the details.

## Goals / Non-Goals

**Goals:** a short answer that the agent can act on without comparing; one place that knows what others did to an object, for other commands too.

**Non-Goals:** waiting for a change; a history of the steps in between; using it in another command (issue #524).

## Decisions

### What is kept

`Since` in `since.py` starts at a `read` with the board as it was. The agent's own changes are put into that board. For what others set it keeps
the last value of each property and who set it. What differs between that board and the one of now is what others did.

- `Since.of(id, board)` answers for one object: added, changed or removed, and by whom, with the properties of each person. `Since.all(board)`
  does it for the whole board. Both `read --changes` and the number in the answer of `change` come from there.
- When the agent sets a property that somebody else had set, its own value counts and nothing is told. When its undo brings back the value of the
  other person, that is told, as the agent never read it.
- What only follows another object is not told: the places of a connector's stuck ends, as with undo (ADR-6J3C6DPN). The drawing order is told
  when it was set. The board's grid and palette are not, as `read` does not print them.

### The answer

`people` as in `read`, `added`, `changed` and `removed`, and `about` when the description or tags changed. An object that two people changed has two
entries in `changed`, so that each has one `by`. The new values stand under `props`, as in a patch, and are those `read` prints: handwriting as its
box, unless `--full` is given. With `--relative`, a property counts when its relative value is different. So a moved frame is one entry, without
what it took along.

An object is named by its type and its name or text, cut to 80 characters. For a diagram the start of its source stands in for these.

### After a lost connection

The room gives the board as it is, and the ids of the agent's changes that it has applied. The tool first applies those that had not come back,
and counts the rest of the difference as done by nobody knows whom: `"by": null`, with a sentence in `not_known_who`.

### Older `join`

`read --changes` is sent as a command of its own, as `change --try` is, so a `join` from before it refuses it and does not answer with the
whole board.

## Risks / Trade-offs

- A frame that the agent moves takes along what it holds, at places the tool sets. When somebody had moved an object in it since the last read, that
  move is no longer told: the place is the agent's now.
- The number in the answer of `change` counts what a moved frame took along, while `read --changes --relative` leaves it out.
