# Design

## Context

`join` stays in the room as a process of its own, and the other commands reach it (ADR-6HYG7N48). It already keeps the
agent's changes for `undo`, so it is where names can last as long as the stay.

## Decisions

- **The session keeps one table from name to id** (ADR-6J0Y2C07). `prepare` gets it and turns names into ids, so the
  patches that go to the room hold ids only. One function, `named` in `board.py`, looks a name up and refuses it when
  its object is gone; `change` and `look --frame` both use it.
- **Order:** a name of the present list, a whole id, a name of an earlier change, the start of an id. A name in a list
  can never be a whole id on the board, because that is refused as taken.
- **A name given again in a list** means the new object for ends and frames, also before the object is added, as names
  in a list always did. For `set` and `remove` it means the earlier object until the new one is added: the new one is
  not there yet, and a list that replaces an object reads naturally that way.
- **Undo gives moved names back.** Each change in the history holds the ids its names had before. Otherwise a drawing
  made twice by mistake and taken back once would leave the first one without names.
- **`look --frame`** also takes titles. The agent's name wins over another frame's title, and a title still counts when
  the agent's frame of that name is gone.
- **`goes_by` in `read`**, not `name`, because a frame has a property `name`. `names_moved_from` in the answer of
  `change` holds the earlier ids, and is there only when a name moved.
- Names the tool makes up for objects without one, such as `#2`, are not kept: every list has them.

## Risks

- An agent copies `goes_by` from `read` into an object. The tool refuses it as a property malzeit does not have, and the
  skill says that it is none.
