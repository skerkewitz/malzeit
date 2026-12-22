# Design

- **The stops grow by a factor**, since a step from 1 to 2 looks as large as one from 6 to 12, and the
  three widths of before, 1.5, 3 and 6, are among them, so old boards sit on stops.
- **Between two stops the knob lies after their ratio** (on a log scale), so that a width typed or
  dragged with Shift shows where it looks.
- **0.5 to 50** for typed and free widths: thinner is lost on most screens, thicker is a filled
  shape rather than a line.
- **The preview** is the engine drawing the selected objects at the width without changing the board
  (`previewWidth`); the end of the drag is one change through `setWidth`. Others in a room see the
  result, not each stop on the way, as with any drag.
- **A burst** of the wheel or keys ends after 400 ms without another one.
- **Text size** was the width under another name; with ten widths and free values that link breaks.
  Texts take the three sizes shapes already offer for their text, in the inspector and, for texts
  alone, in the quick bar, where it takes the place of the width.
- **The quick bar and the pen's row** get one button that shows the width as a line and opens the
  control below it. The control stays open for several tries and closes on Escape or a press
  elsewhere.
