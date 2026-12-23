# Design

## Colours are checked in one place

`colorIn` in `web/src/engine/color.ts` takes `#rrggbb` and `#rrggbbaa` and nothing else. Every object from a
file, the clipboard, the browser's storage or the room passes it, and so do the commands and the recently used
colours. No other text can reach an SVG or a style of the page.

## A change says what its colour is for

`recoloured` and `styleAfter` told a note's colour from a line's by looking it up in two lists. With free colours
that is impossible, so a change of style has `color` for lines and `noteColor` for notes. Copied styles kept the
two apart already.

## See-through lines are drawn as one picture

The head of an arrow lies over the end of its line, and a cylinder's inner line over its outline. Drawn one after
the other in a see-through colour they would add up. The painter's `faded` draws the parts opaque and lets the
whole through: in an SVG as a group with an opacity, on a canvas through a second canvas as large as the part in
view. A shape's fill has its own opacity and is drawn before. Opaque objects take the same path as before.

## The picker is one change

The picker shows its colour as the width control does, by drawing the objects in another style without changing
them. The change is made when the picker closes, before the press or key that closed it reaches the board.
Others in the room therefore see the colour once it is chosen.
