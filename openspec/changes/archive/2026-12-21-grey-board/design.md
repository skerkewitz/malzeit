# Design

- **`#ececec`, not Miro's `#f2f2f2`.** The light grey fill is `#f1f3f5`. On `#f2f2f2` the two differ by
  a colour distance (CIE76) of 1.3, below what the eye tells apart; on `#ececec` by 2.7. Changing the
  fill instead would change which fills files may hold, a new format for a shade. `#ececec` is still
  close to Miro's grey, 4.5 against 6.6 from white.
- **Neutral.** The note and fill colours stay as they are next to it; the panels' cool greys did not
  look off beside it.
- **The grid** keeps Miro's step from board to line: `#dcdcdc` is as far below `#ececec` in
  lightness as `#e2e2e2` is below `#f2f2f2`. The frames' grids are drawn over white and stay.
- **The grey is the page's**, set in CSS behind the canvas. The canvas stays transparent where nothing
  is drawn, so exports, which draw their own background, and the tests that read the canvas are as
  they were.
- **The image placeholder** (`#f1f3f5` with a `#ced4da` outline) keeps its outline, so it stays
  visible.
