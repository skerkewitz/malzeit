# Design

## Context

The brainstorm of 2026-12-20 left elbows as they were and said that only re-routing keeps segments
straight when a box moves (`docs/brainstorm/connector-control-points_2026-12-20.md`).

## Decisions

- **What is stored, and why it is not `via`:** ADR-6HS6GHSY.
- **The first and last segment add segments.** They are held by an end. A free end turns onto the
  moved segment, which adds one; a stuck end first leaves its box as before, which adds two.
- **Lining up joins.** Within 6 screen pixels of a parallel neighbour a moved segment snaps to it.
  That is the only way to take segments away; there is no double-click for it, because a segment
  that goes has to say where its neighbours meet.
- **The handles say what they do.** Segments that only move have the diamond of the old bend
  handle, the two that add segments the small light circle that adds a control point elsewhere.
- **An inner segment has its handle however short it is**, as the bend handle had.

## Risks

A detour round a box follows the connector's ends by a share, not the box. When an end moves far,
the detour can run through the box again and has to be moved.
