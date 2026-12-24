# Design

## Context

See proposal.md, "Why". `stickAt` in `dots.ts` decides for the connector tool, the handles and the dots where an end goes. It
looked at one object: the one under the end, or else the topmost near it.

## Goals / Non-Goals

**Goals:** one rule for all ends, which can be said in a sentence: the nearest point wins.

**Non-Goals:** handles, texts of connectors, the arrow chosen for new connectors, Escape during a drag; keys for the pen.

## Decisions

**All objects are asked, and the nearest point wins.** Points at one place, as the centres of two boxes in each other,
go to the object the end is on, then to the one drawn last. The record made with this change says why.

**A frame hides points, not objects.** Whether a point counts is asked at the point, not at the pointer: a point covered by a
frame is out of reach from both sides of the frame's edge. A point on the very edge, as of a box that touches the frame, still counts.

**On its own object, a drag from a dot sees only what lies on that object.** That is what was drawn later and covers a part of it, but
not all of it: a box drawn around it later is no target there. The preview follows the same rule, so it never shows an end that the release drops.

**The pen uses `stickAt` for both ends once the stroke is recognised.** The pen ignores the grid, so its ends do too. The line as it was
drawn is kept for the next stroke, since a head may be aimed at either place.

## Risks / Trade-offs

- [An end inside a box near its side can go to the box beside it] → Only when that point is nearer; the filled point shows it, and Ctrl switches it off.
- [Each move asks all objects] → Those whose box is out of reach are skipped before their outline is computed.
