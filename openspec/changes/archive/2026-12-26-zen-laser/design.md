# Design

## Context

The engine has one state for a board that is only looked at, `setViewOnly`, for Zen Mode and the viewing page (ADR-6J3F3EKB). A second
value said whether links open, which told the two apart. In Zen Mode the engine's tool can be the laser pointer while the
name of the tool stays the one that is active after leaving.

## Goals / Non-Goals

**Goals:** a drag in Zen Mode points at once; one Escape leaves.
**Non-Goals:** a presentation with an order (issue #407); a hint about `K` on the page, as Zen Mode shows no controls and no key hints.

## Decisions

**`setViewOnly` is told that it is for Zen Mode**, in place of whether links open. The laser pointer and the links both follow from it.
**The engine picks the laser pointer when Zen Mode begins**, after it ended what was open with the tool of before. The name of the tool
does not change, so leaving needs nothing new, and `K` is forgotten by itself.
**Escape needs no rule of its own.** The engine gives up a drag before the page sees the key, and the page then leaves Zen Mode.
The order in ADR-6J3VB48W holds as it is, and the statements of ADR-6J41JTXY and ADR-6J3F3EKB stay true, so no new record is needed.

## Risks / Trade-offs

- [Whoever moves the view in Zen Mode by dragging with the left button now draws a trail] → It fades by itself. Space, the middle button and `K` move the view, and the guide says so.
- [In a room everybody sees a trail drawn by mistake] → As with the laser pointer outside Zen Mode.
