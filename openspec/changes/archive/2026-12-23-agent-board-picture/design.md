# Design

## Context

What travels how, and who draws, is decided in ADR-6HZYZN9P. This file holds the details.

## Goals / Non-Goals

**Goals:** a picture that shows what malzeit draws; nothing to install; no picture left on the server.

**Non-Goals:** pictures without an open tab; pictures that follow the board live; the user's selection or the pointers in it.

## Decisions

### The messages

| Message | From, to | Holds |
|---|---|---|
| `look` | agent, server | `id` of its own; `frame` (an id) or `area` (`x y w h`), or neither for the whole board |
| `draw` | server, one tab | `id` made by the server; `frame` or `area` |
| `drawn` | that tab, server | `id`; `picture`, a PNG in base64, or null when it cannot; `area` it shows; `missing`, how many diagrams and images are grey boxes |
| `picture` | server, agent | the agent's `id`; `picture`, `area`, `missing`; or `why`: `nobody` or `no-answer` |
| `looked` | server, everyone else | `from`, the agent |

A page adds `draws=1` to the address of its event stream. An older page does not, and the agent's tool does not
either. Messages a page does not know it ignores already, so `looked` harms no older one.

`drawn` goes out beside the session's batches and not in one, so a slow upload does not hold up the user's drawing.
Order does not matter for it. An answer nobody waits for is dropped without an error, since a slow tab cannot know.

### Which board

The tab draws the confirmed board of its session. The agent's own last change is on it, because the server put it into the
stream before the question. The screen would be wrong in a hidden tab: the session hands changes to the engine in
`requestAnimationFrame`, which stands still there. Tried in Chromium with a page that was really hidden: `decode()` of an image
works, no animation frame comes, and a picture with a diagram takes about a second.

The engine works on copies of the objects, so that what it derives for connectors does not touch the board on screen.

### Diagrams and images

The tab waits at most 4 seconds for the diagrams and images in the part shown. What is not there then is a grey box and
is counted in `missing`, and the tool says so: a model would otherwise describe the grey box.

### Size

At most two pixels per board unit and 1568 pixels on the longest side. Above 2 MB the tab draws it again smaller. Frame titles keep
at least the size they have at 100%, and the margin grows with them.

### The command

`look` runs beside the other commands, so that `read` and `change` do not wait for it. The files lie in a
folder only the user can read, which goes when the agent leaves; `look file.png` puts one elsewhere.

## Risks / Trade-offs

- A board of several screens gives small text. The answer has `pixels_per_unit`, and the skill says to look at a part.
- A page can send a false picture. So can everyone who draws; whoever is in the room is trusted with the board.
