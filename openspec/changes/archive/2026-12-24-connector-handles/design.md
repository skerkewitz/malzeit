# Design

## Context

See proposal.md, "Why". `setTool` returned early for the active tool and set heads only on a change between Line and Arrow.
`handleAt` tried the end, then the start, and compared each only with the control points and segments. `labelDrag` turned down
the texts at the ends, so the drag became one of the line. A tick (ADR-6HX080GS) is a line of the one property `text`.

## Goals / Non-Goals

**Goals:** the four fixes, with no change of the file format or of what a room sends.

**Non-Goals:** which style new objects take over from a selected one (issue #392), Escape during a drag (issue #390), dragging the texts at the ends to a place of their own (ADR-6HXBF8E1).

## Decisions

**The tool's button counts as choosing.** It shows Line or Arrow with its key, so it does what the key does. Were it to
keep picked heads, the button and its key would differ, and a button showing an arrow would draw a line.

**One search for the nearest handle.** Every handle of the connector is offered with its reach, 12 pixels for ends and 6 for the others, and
the nearest wins. Of two exactly as near, the end goes before the start and both before the rest. As the ends reach 12
pixels, each of them can be taken from its side even on an arrow of one pixel. A double-click that removes a control point
uses the same search, so it removes the point that a drag would move.

**A drag on a text at an end does nothing when an end sticks.** Such a line is always reshaped by a drag and never moved, so there
is no other drag to fall back to. Moving it would tear it off. A line that sticks to nothing moves by its text as by its line.

**A tick names its text.** `Tick` gets a `place` for the texts at the ends, and the mending of ticks in a room goes text by text.
The room still gets the plain property. ADR-6J37YK5G records it.

## Risks / Trade-offs

- [Heads picked for a selected arrow were taken over by the next arrow] → They no longer are, as every way to the connector tool chooses Line or Arrow. An arrow drawn from a dot still looks like the last one drawn.

## Migration Plan

None: no stored data changes.
