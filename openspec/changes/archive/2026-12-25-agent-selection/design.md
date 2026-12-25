# Design

## Context

Who is asked, how, and who sees it is decided in ADR-6J3ZCCPQ. This file holds the details.

## Goals / Non-Goals

**Goals:** "this note" works without a second command; no guess about who is meant.

**Non-Goals:** following the selection live; showing it to others.

## Decisions

### The messages

| Message | From, to | Holds |
|---|---|---|
| `selection` | agent, server | `id` of its own; `of`, the client id of the person |
| `tell` | server, that person's page | `id` made by the server |
| `told` | that page, server | `id`; `selected`, the ids of the selected objects, at most as many as a board may hold |
| `selected` | server, agent | the agent's `id`; `selected`; or `why`: `nobody` or `no-answer` |
| `looked` | server, the person asked | `from`, the agent; `selection: true` |

A page adds `selects=1` to the address of its event stream, as `draws=1` for pictures.

The server's `Look` stands for both questions. With `of` it has one page to ask instead of three, and everything else is shared: the
time a page has, the question that ends when the asker or the page goes, one open question per participant, four per room, 30 a minute.

### The answer

The tool looks the ids up on its own board and prints the objects through the code of `read`, in the drawing order, with `--full` and
`--relative` as there. An id that is not on its board, such as an object deleted a moment ago, is listed in `not_on_the_board`. With nothing selected the answer has
`"nothing_selected": true`, so that an empty list is not taken for a failure.

The page answers at once, also in a hidden tab: no animation frame is needed. `told` goes beside the session's batches, as `drawn` does.

### The name

The exact name counts first, then one that differs only in upper and lower case or in spaces at its ends. More than one, or none, is refused before anything is sent.

### What the person sees

The eye is the one for a picture. The tooltip has a line for each kind with its time, so that a selection does not hide when the agent last looked at
the board.

## Risks / Trade-offs

- Two tabs of one person are two people of one name. The tool says what to do: close one, or join under another name.
- A page can tell a false selection. So can everyone who draws; whoever is in the room is trusted with the board.
