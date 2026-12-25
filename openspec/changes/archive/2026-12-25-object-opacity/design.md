# Design

## Context

A group is only an id in the `groups` of its members (ADR-6HTF8BQ9), so it has no place for a value. See-through lines are
already drawn on a canvas of their own and laid on the board as one picture.

## Goals / Non-Goals

**Goals:** a pale panel in two clicks, the same on the board, in a PNG and in an SVG, and no cost for a board without it.

**Non-Goals:** opacity of frames, a control in the quick bar, a key.

## Decisions

- Each member carries the group's value in `groupOpacity`, by the group's id. Where members differ, the lowest one that has a
  value counts (ADR-6J4VT1RN).
- `drawObjects` in `fades.ts` draws a list for the board, the exports and the overview map. It goes through the list once more
  only when something in it has an opacity.
- Where the parts of an object cannot show through each other, as in strokes, connectors, texts and shapes without a fill, the opacity
  goes into its colour. That looks the same and needs no canvas.
- A picture is mixed with the board as a whole, so a mark in it could not multiply with what is below the picture. A mark that
  nothing else of its picture covers is therefore drawn after the picture, with the same opacity.
- An object left alone in a group counts as an object (`arranging` spec), so the row shows both values multiplied and setting
  it takes the group's away.
- The overview map lets the parts of a faded object show through each other, as it does for see-through lines: at that size
  nobody sees it, and it needs no canvas for each.

## Risks / Trade-offs

- A mark that something else of its faded group covers does not mix with what is below the group → rare, since marks lie
  on top of what they mark.
- Many faded groups in view cost time → measured; the numbers are in ADR-6J4VT1RN.
