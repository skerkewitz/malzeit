# Design

## Context

`taking_back` in `board.py` compared a property the agent had set with its value now, but removed an added object unseen.
`with_colour` in `objects.py` turned a name into its value only for `color`.

## Goals / Non-Goals

**Goals:** the agent's undo damages nothing that others made, and a colour name works wherever a colour does.

**Non-Goals:** the app's own undo; colour names in the room or the file, which hold values only (ADR-6HYDD9RB).

## Decisions

- **What is kept** and how the tool tells its own changes from those of others: ADR-6J3C6DPN.
- **A property counts by its value.** Selecting an object, or opening a note and closing it unchanged, sends nothing.
- **Groups and frames.** Grouping an object, or putting it into a frame, changes the object's own `groups` or `frame`, so it is kept like
  one with another text. An object that somebody else put into the agent's frame names that frame, so the frame is kept.
- **What stays in a frame that goes** belongs to the frame around it, as when the agent removes a frame.
- **One list of names.** `blue`, `green` and `orange` are both line and note colours. Lines, text and grids take the strong
  ones, notes and fills the light ones, on which the text can be read. The other names mean one colour everywhere.

## Risks

- An arrow of the agent goes although somebody moved both boxes it connects and they stay. A browser sends the same for
  an arrow that was moved along and one that only followed.
