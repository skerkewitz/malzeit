# Design

## Context

A mark is a stroke with `highlight` (ADR-6J3XA533), and its width is one of its lengths, with limits, when it is scaled (ADR-6J4X1K7F). Until now
all widths shared one list of stops and one pair of limits.

## Goals / Non-Goals

Goals: stops that fit the text sizes, limits by what the object is, one width control for both. Non-goals: a width that follows
the text below the mark, and other stops for the pen.

## Decisions

- **Two ranges, chosen by the object.** `style.ts` has one range for lines and one for marks, each with stops, limit and
  first width. Picking, pasting a style and scaling ask the object which holds; the control is told which one to show.
- **The stops were tried on text.** Marks of all eight widths over two lines of text at 16, 24, 36, 64 and 96 showed that the
  stop as high as the line covers it with its descenders and leaves the next line free. 16 to 24 suit small text, 60 lies between.
- **Anything else selected brings back the ordinary stops.** A width goes to all selected objects, so the smaller limit has to hold for all.
- **The button's line grows by ratio.** From 4 pixels at 16 to 18 at 120, in a button 26 pixels high, each stop is at least a pixel thicker than the last.

## Risks / Trade-offs

- A copied mark of 120 pasted as a style onto a pen stroke gives 50. That is the pen's limit, as with a typed number.
