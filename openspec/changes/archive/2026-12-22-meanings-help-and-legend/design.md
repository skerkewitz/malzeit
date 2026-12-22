# Design

## Context

The meanings and the seven words are fixed lists, the same on every board. A legend is for the reader of an
exported picture, so it has to be on the board.

## Goals / Non-Goals

**Goals:**
- One sentence for each meaning, written once and shown in the help, the tooltips and the legend.

**Non-Goals:**
- A legend that follows the board, or one for colours and line styles.

## Decisions

**The legend is made once** (ADR-6HXZYKRE). It consists of texts, shapes and arrows in one group.

**It goes below everything on the board and is not selected.** Export takes the selection when there is one,
so a selected legend would be exported alone. The view changes only when the legend is not fully in it.

**The examples are drawn by the engine** onto small canvases, with the code that draws the board, so they
cannot look different from the shapes people get.

## Risks / Trade-offs

- [A legend is out of date after a new meaning is used] → Delete it and insert it again.
- [An old legend's own samples count as used meanings when another is inserted] → The same: delete the old one
  first.
