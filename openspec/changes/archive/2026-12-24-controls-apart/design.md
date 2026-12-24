# Design

## Context

The toolbar and its row were centred with `left: 50%` and the notice had a fixed place in the window. None knew of
anything beside it. The source editor floats and takes no room from the board, so only the window and the inspector
change the board's width.

## Goals / Non-Goals

**Goals:** no two of these controls overlap in the window widths people use, without a visible jump on the way.

**Non-Goals:** the viewing page, and a toolbar that changes its buttons in a narrow window.

## Decisions

- One function, `topPlace` in `placement.ts`, takes the widths of the board, the toolbar, the menu with the name and the
  folded inspector's bar, and gives the toolbar's place and the most width of the name. CSS alone gets as far as moving
  the toolbar aside, with a grid of three columns. It cannot shorten the name by what the toolbar needs, hold the toolbar still
  while the name is written, or tell the quick bar about the second line. The browser reports the widths
  before it paints, so nothing shows in a wrong place first.
- The row's place is CSS: centred on the toolbar's middle and held inside the board by a `clamp`.
- While the name is written, the width it had before counts for the toolbar. The field may grow up to the toolbar and
  scrolls from there on. The toolbar moves once, when the field is left.
- The name's least width is the 96 pixels its field had as a minimum before. Below that a second line reads better than
  a few letters.
- Each quick bar and the line with the keys report where they are, and the notice takes the first free place: its
  usual one, one right above the controls at the bottom left, then above the bars. It stays in the middle and keeps a place that is still free, also when what
  pushed it away is gone. When it shows already and has to move, it goes so far up that the bar fits below it. Right above the
  bar, a bar on its way up would push it ahead in every frame. The reports are the same values the bars are placed with, so the notice moves in the same frame.
- The notice is drawn before the quick bar, so that popups of the bar lie over it.
- The notice belongs to the board now, not to the window, as the quick bar does. Its usual place is 24 pixels higher, above a line of keys, so
  that a drag does not push it.

## Risks / Trade-offs

- A name written while the toolbar is pushed aside has little room until the field is left. It scrolls in the field.
- Below about 550 pixels of board the toolbar itself is wider than the board, as before.
