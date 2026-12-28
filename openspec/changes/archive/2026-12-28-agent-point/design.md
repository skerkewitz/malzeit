# Design

## Context

What is shown, and that no view moves, is decided in ADR-6JDZVTSS. A browser sends its pointer and what its laser pointer drew in `presence` messages, at most
every 33 ms. The server passes them on, keeps none, and refuses more than 8 pieces of trails or 500 points in one. This file holds the details.

## Goals / Non-Goals

**Goals:** to be noticed by somebody who looks over from another window, and to leave nothing behind.

**Non-Goals:** pointing while the agent writes; a change of the server or the app.

## Decisions

### One leg for each object

`pointing.py` holds geometry and time alone, `room.py` sends. For each object the pointer travels for 0.6 s and then the time at the object begins: 1.3 s
round it, then rest. A point of a trail stays for 3 s while the button is held (ADR-6J41JTXY), so the trail runs round again every 2.8 s,
without the pointer, whose name would cover the text each time. Back along a connector it runs the other way. Where an object is, is
looked up when its turn comes, as people draw meanwhile.

The points are spaced by time, 8 ms apart, and carry their age, so that a slow connection shows them late but not jerkily. After a stall only
those of the last 3.9 s are sent: older ones are gone for everybody, and these stay below 500. Each leg has a trail with a number no
earlier one had, or a new trail would go on where a fading one ended.

### Sizes and views

The tool does not know a window in pixels, only the part of the board it shows. It takes the longer side as 1400 pixels, which decides how far
the trail lies from the object. For an object wider or higher than a view, the trail runs round the part of it in the middle three quarters of
that view, free of the bars at its edges. With several people it is the view that moved last among those that show part of the object.

Somebody sees the place when the middle of the trail is in their view. It is asked when the pointer rests, since views move. Other
agents, whose names end in "(AI)", have no view and are not listed.

### The end

The command's process holds a line to the `join`. When that line closes, the `join` stops pointing. It drops the trail then, as Escape does, and ends
it otherwise. If the message that takes the pointer away does not get through, it is tried again for 10 s, after which the server counts the agent as gone.

## Risks / Trade-offs

- A `join` that is killed hard leaves its pointer until the server notices, up to 40 s. A browser that crashes does so too.
- The command returns after the pointing, so words that follow it come too late. `SKILL.md` tells the agent to say them first.
