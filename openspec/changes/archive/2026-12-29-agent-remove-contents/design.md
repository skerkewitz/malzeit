# Design

## Context

A removed frame leaves what it holds (ADR-6J13PW9N), and the last change can be taken back in one step. The tool knows what the agent added
(ADR-6J3C6DPN), and what others did since the agent last read the board (ADR-6JDYXCM0).

## Goals / Non-Goals

**Goals:** one patch for a drawing of many parts; no object of somebody else goes by accident.

**Non-Goals:** a change of the plain `remove`, which names one object on purpose; removing by type or by area.

## Decisions

### Whose an object is

The agent's are the objects it added since it joined. Any other counts as somebody else's, however long ago it was added and read. One of the agent's own counts as somebody
else's too when another person changed it by the rule of undo, so not when only the drawing order is different, and the agent has not read that
change. Before the first read of the whole board every such change counts.

An agent that left and joined again owns nothing any more. It gets the refusal, whose text says what to add to the patch and what "yours" means. Keeping
the ownership over a stay was left out: a new `join` is a new participant, and the tool keeps nothing after it left.

The tool notes who added an object while it was in the room. For older ones it says only that the agent did not add them.

### The patches

- All ids that go are worked out from the board at that place of the list, so a list can remove a group and draw it again.
- Where a frame of a group goes without its contents, those move into the frame around it, as with a plain `remove`.
- Connectors that stuck to something removed stay where they are, as with a plain `remove`.
- A locked object stops the whole patch, also when it is only part of the contents.
- `contents` is refused for an object that is no frame and for a group without one, and `others` beside a plain `remove`: either would be a
  misunderstanding.

### The answer

`removed_together` has the patch with the number of `objects`, and `of_others` with the id, type, words and reason of each. Their ids are not in `removed`, as
a thousand ids would be the longest part of the answer. A refusal names at most 20 objects and counts the rest; `--try` with `"others": true` names all of
them without removing any.

### Older `join`

It refuses every patch with a key it does not know, and with it the whole list, so nothing is needed for it.

## Risks / Trade-offs

- An object that somebody puts into the frame between the check and the change stays, without its frame. The time is that of one request.
