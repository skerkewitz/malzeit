# Design

## Context

A board is a flat list, a relationship is a property of the dependent object, and the order is a key on each
object (ADR-6HRMMRE9). Up to now frames were drawn first and the rest after them, by key, whatever frame it is
in (ADR-6HV1C5HJ). So on an existing board the contents of a frame can lie between objects that are in none.

## Goals / Non-Goals

**Goals:** boards of older versions look exactly the same, from their content alone, in rooms too; reading
ends on every board, also with a circle; the app and the agent's tool agree.

**Non-Goals:** cutting off what sticks out; migrating keys.

## Decisions

- **`frame` on frames, resolved in one place.** The lowest id of a circle is in none. Alternative: refuse the
  change on the server, which knows no rules about objects.
- **A frame gets `layer` when it is ordered.** Comparing keys only among the things in the same frame was the
  first idea. It cannot show an older board as it was, where contents and loose objects are interleaved, and it
  hides arrows that run between two frames behind one of them. So a frame without `layer` is on the floor of
  its container and shares the order of what is beside it; one with it is compared as one thing.
- **Behind the frames is a range of keys.** Sending an object to the back has to put it behind frames on the
  floor, which it was not before. A key below a fixed one, which no older board has, says so. Alternative:
  another property, which would have to be kept in step with the key.
- **The browser that changes the board sets the keys**, in the same step as `frame`, when something changes
  its layer.
- **Shared cases** in `testdata/frames/` hold both rules for both implementations.

The record is ADR-6J0YKWCT.

## Risks / Trade-offs

- [Two people order and move at once] → the last value of each property wins, and every state can be drawn.
- [Very deep nesting] → no recursion in what reads a board; a test with 3000 levels.
