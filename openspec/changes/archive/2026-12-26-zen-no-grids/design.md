# Design

## Context

The scene draws the board's grid first and the layout grids of each frame with the frame. The board has one grid for everybody
(ADR-6HTW09ZS), and Zen Mode concerns one person's page (ADR-6J3F3EKB).

## Goals / Non-Goals

**Goals:** no grid in Zen Mode, and nothing to bring back after it.
**Non-Goals:** a setting that hides grids elsewhere; the viewing page.

## Decisions

**The layers ask whether grids show, and skip only the drawing.** Switching the grid off and on again would be a change of the board, for everybody in the
room and in the history. What snaps to grids is asked elsewhere and stays, as nothing is drawn or moved in Zen Mode.

## Risks / Trade-offs

- [Somebody with Zen Mode on does not see a grid that the others talk about] → Leaving Zen Mode shows it.
