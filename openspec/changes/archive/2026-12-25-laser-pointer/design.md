# Design

## Context

A room already sends each person's pointer, view and what they write in as `presence`, at most every 33 ms and one batch at
a time. The server passes it on and keeps nothing. The live layer draws the pointers above the board.

## Goals / Non-Goals

**Goals:** a circle is seen whole when it closes, by everyone, and leaves nothing behind.

**Non-Goals:** presentation (issue #407), and settings for the colour, the width or the times.

## Decisions

- The trail is presence and never an object (ADR-6J41JTXY).
- A presence carries what was added since the last one: pieces of trails, each point with its age. The receiver counts
  back from when the message came, so clocks that differ do not matter, and each page fades the trail by itself.
- While the button is held a point stays 3 seconds, and once it is up, 1 second. Fading takes 1 second. At the release the
  time that is left is shortened in proportion, so that nothing jumps and the start still goes before the end. With 1 second
  throughout, the start of a circle was half gone when the circle closed; with 2.5 seconds that still happened to a slow one.
- In Zen Mode the laser pointer is on or off apart from the active tool. After leaving, the tool is the one of before, as
  `page-layout` has it. Zen Mode begins with the laser pointer on when it was the active tool.
- Escape during a drag takes the trail away at once, also for the others, as it does for a stroke of the pen.

## Risks / Trade-offs

- Trails that were lost with a failed request are not sent again → the next points join on with a straight line, for a second or two.
- While a trail shows, the live layer is drawn with every frame → only until the last trail is gone.
- An older server drops the trail, and an older browser takes no notice of it → no version is raised.
